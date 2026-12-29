import { isBoolean, isPlainObject } from "@auaust/toolkit";
import { flatMap } from "@auaust/toolkit/array";
import { keys } from "@auaust/toolkit/object";

import { listOpenedSlots } from "#parts/extensions/utils/listOpenedSlots.ts";
import { loadLazy } from "#parts/extensions/utils/loadLazy.ts";
import { readPayload } from "#parts/extensions/utils/readPayload.ts";
import type {
  EntryShape,
  ExtensionShape,
  ListedPackage,
  ModuleEntry,
  PackageSource,
} from "#parts/extensions/types";
import type { Contribution } from "#versions/contributions";

function listKnownKeys(
  opening: readonly PackageSource[],
): ReadonlySet<string | undefined> {
  return new Set(
    flatMap(opening, ({ key, flags = [] }) => {
      return [key, ...flags];
    }),
  );
}

interface KeyedSlot {
  /**
   * The name the package writes the slot by.
   */
  readonly slot: string;
  readonly key: string;
}

/**
 * The key a payload states each slot at: a former name of the slot where the
 * payload lacks its key and nothing else reads that name.
 */
function findKeys(
  payload: Readonly<Record<string, unknown>>,
  opening: readonly (PackageSource & {
    readonly slot: string;
    readonly formerNames: readonly string[];
  })[],
): readonly KeyedSlot[] {
  const known = listKnownKeys(opening);

  return flatMap(opening, ({ slot, key, formerNames }) => {
    if (key === undefined) {
      return [];
    }

    const former = payload[key] === undefined
      ? formerNames.find((name) => {
          return payload[name] !== undefined && !known.has(name);
        })
      : undefined;

    return [
      former === undefined ? { slot, key } : { slot: former, key: former },
    ];
  });
}

function readKeyed(
  payload: Readonly<Record<string, unknown>>,
  path: string,
  keyed: readonly KeyedSlot[],
  findings: string[],
): Readonly<Record<string, Contribution<EntryShape>>> {
  const read = keyed.filter(({ key }) => payload[key] !== undefined);

  if (read.length === 0) {
    const keys = keyed.map(({ key }) => key).join(", ");

    findings.push(`its ./${path} export holds none of: ${keys}`);
  }

  return Object.fromEntries(
    read.map(({ slot, key }) => {
      const label = `"${key}" of its ./${path} export`;

      return [slot, readPayload(payload[key], label, findings)];
    }),
  );
}

function readFlags(
  payload: Readonly<Record<string, unknown>>,
  path: string,
  opening: readonly PackageSource[],
  findings: string[],
): readonly string[] {
  const known = flatMap(opening, (source) => {
    return source.flags ?? [];
  });

  return known.filter((flag) => {
    const stated = payload[flag];

    if (stated !== undefined && !isBoolean(stated)) {
      findings.push(`"${flag}" of its ./${path} export must be a boolean`);
    }

    return stated === true;
  });
}

function listUnread(
  payload: Readonly<Record<string, unknown>>,
  path: string,
  opening: readonly PackageSource[],
  keyed: readonly KeyedSlot[],
): readonly string[] {
  const known = new Set([
    ...listKnownKeys(opening),
    ...keyed.map(({ key }) => key),
  ]);

  return keys(payload)
    .filter((key) => !known.has(key))
    .map((key) => `"${key}" in its ./${path} export`);
}

/**
 * What a listed package states for the slots `extensions` open to packages, its
 * flags stated as `true`, and the keys nothing reads.
 *
 * @throws {Error} The package offers no path a slot opens, or a payload there is
 * malformed, holds more than plain data or lists nothing a slot reads.
 */
export async function loadPackageContributions(
  name: string,
  {
    extensions,
    locate,
  }: {
    extensions: readonly ExtensionShape[];
    /**
     * The package's module at a subpath, loading its default export; `undefined`
     * when the package exports no file there.
     */
    locate(path: string): Promise<ModuleEntry | undefined>;
  },
): Promise<Pick<ListedPackage, "contributes" | "flags" | "unread">> {
  const sources = Map.groupBy(listOpenedSlots(extensions), ({ path }) => path);

  const contributes: Record<string, Contribution<EntryShape>> = {};
  const unread: string[] = [];
  const flags = new Set<string>();
  const findings: string[] = [];

  let offered = false;

  for (const [path, opening] of sources) {
    const located = await locate(path);

    if (located === undefined) {
      continue;
    }

    offered = true;

    const modules = opening.filter(({ key }) => key === undefined);

    for (const { slot } of modules) {
      contributes[slot] = [located];
    }

    if (modules.length === opening.length) {
      continue;
    }

    const payload = await loadLazy(located);

    if (!isPlainObject(payload)) {
      findings.push(`its ./${path} export has no object as default export`);

      continue;
    }

    const keyed = findKeys(payload, opening);

    Object.assign(contributes, readKeyed(payload, path, keyed, findings));

    unread.push(...listUnread(payload, path, opening, keyed));

    for (const flag of readFlags(payload, path, opening, findings)) {
      flags.add(flag);
    }
  }

  if (!offered) {
    const paths = [...sources.keys()].map((path) => `./${path}`).join(", ");

    findings.push(
      `it exports none of the paths extensions read, or maps them to missing files: ${paths}`,
    );
  }

  if (findings.length > 0) {
    throw new Error(
      `Invalid package "${name}", to fix there or remove from \`extensions\`:\n${findings.join("\n")}`,
    );
  }

  return {
    contributes,
    flags: [...flags],
    unread,
  };
}
