import {
  isArray,
  isBoolean,
  isNumber,
  isPlainObject,
  isString,
} from "@auaust/toolkit";
import { flatMap } from "@auaust/toolkit/array";
import { entries } from "@auaust/toolkit/object";

import { listSlotDeclarations } from "#parts/extensions/utils/listSlotDeclarations.ts";
import type {
  EntryShape,
  ExtensionShape,
  ListedPackage,
  ModuleEntry,
  PackageSource,
} from "#parts/extensions/types";

function findNonData(value: unknown, path = ""): string | undefined {
  if (value == null || isString(value) || isBoolean(value) || isNumber(value)) {
    return;
  }

  if (!isArray(value) && !isPlainObject(value)) {
    return path;
  }

  for (const [key, nested] of entries(value)) {
    const found = findNonData(nested, path === "" ? key : `${path}.${key}`);

    if (found !== undefined) {
      return found;
    }
  }
}

function readEntries(
  listed: unknown,
  label: string,
  findings: string[],
): readonly EntryShape[] {
  if (!isArray(listed)) {
    findings.push(`${label} must be a list`);

    return [];
  }

  return listed.flatMap((entry: unknown, index) => {
    if (!isPlainObject(entry)) {
      findings.push(`${label} holds an entry ${index} that is no object`);

      return [];
    }

    const name = isString(entry.name) ? `"${entry.name}"` : String(index);

    const invalid = findNonData(entry);

    if (invalid !== undefined) {
      findings.push(
        `${label} holds the entry ${name} whose "${invalid}" is not plain data`,
      );

      return [];
    }

    return [entry];
  });
}

function readKeyed(
  payload: Readonly<Record<string, unknown>>,
  path: string,
  keyed: readonly { readonly slot: string; readonly key: string }[],
  findings: string[],
): Readonly<Record<string, readonly EntryShape[]>> {
  const read = keyed.filter(({ key }) => payload[key] !== undefined);

  if (read.length === 0) {
    const keys = keyed.map(({ key }) => key).join(", ");

    findings.push(`its ./${path} export holds none of: ${keys}`);
  }

  return Object.fromEntries(
    read.map(({ slot, key }) => {
      const label = `"${key}" of its ./${path} export`;

      return [slot, readEntries(payload[key], label, findings)];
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

/**
 * The entries a listed package states for the slots `extensions` open to
 * packages, by slot, and the flags it states as `true`; the slot validates its
 * entries once collected.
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
): Promise<Pick<ListedPackage, "contributes" | "flags">> {
  const opened = flatMap(
    listSlotDeclarations(extensions),
    ([slot, declaration]) => {
      return "packages" in declaration && declaration.packages !== undefined
        ? [{ slot, ...declaration.packages }]
        : [];
    },
  );

  const sources = Map.groupBy(opened, ({ path }) => path);

  const contributes: Record<string, readonly EntryShape[]> = {};
  const flags = new Set<string>();
  const findings: string[] = [];

  let offered = false;

  for (const [path, opening] of sources) {
    const located = await locate(path);

    if (located === undefined) {
      continue;
    }

    offered = true;

    const keyed = flatMap(opening, ({ slot, key }) => {
      return key === undefined ? [] : [{ slot, key }];
    });

    for (const { slot, key } of opening) {
      if (key === undefined) {
        contributes[slot] = [located];
      }
    }

    if (keyed.length === 0) {
      continue;
    }

    const payload = await located.load();

    if (!isPlainObject(payload)) {
      findings.push(`its ./${path} export has no object as default export`);

      continue;
    }

    Object.assign(contributes, readKeyed(payload, path, keyed, findings));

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

  return { contributes, flags: [...flags] };
}
