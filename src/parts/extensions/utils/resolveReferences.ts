import { entries, fromEntries } from "@auaust/toolkit/object";

import { createRenamedFinding } from "#parts/extensions/names";
import type { ExtensionShape, RenamedFinding } from "#parts/extensions/types";

/**
 * Brings to current names the extensions each of `extensions` requires and the
 * slots it contributes to.
 */
export function resolveReferences<Extension extends ExtensionShape>(
  extensions: readonly Extension[],
  {
    currentExtensions,
    currentSlots,
  }: {
    /**
     * The current name of each former one.
     */
    currentExtensions: ReadonlyMap<string, string>;
    currentSlots: ReadonlyMap<string, string>;
  },
): {
  readonly extensions: readonly Extension[];
  readonly renamed: readonly RenamedFinding[];
  readonly findings: readonly string[];
} {
  const renamed: RenamedFinding[] = [];
  const findings: string[] = [];

  function resolve(
    source: string,
    subject: string,
    name: string,
    currentNames: ReadonlyMap<string, string>,
  ): string {
    const current = currentNames.get(name);

    if (current === undefined) {
      return name;
    }

    renamed.push(
      createRenamedFinding({
        source,
        subject,
        former: name,
        current,
      }),
    );

    return current;
  }

  const resolved = extensions.map((extension) => {
    const { name: source, requires, contributes } = extension;

    if (requires === undefined && contributes === undefined) {
      return extension;
    }

    const contributed = new Map<string, unknown>();

    for (const [written, contribution] of entries(contributes ?? {})) {
      if (contribution === undefined) {
        continue;
      }

      const slot = resolve(source, "slot", written, currentSlots);

      if (contributed.has(slot)) {
        findings.push(
          `${source} contributes to slot "${slot}" under its current name and a former one, or two former ones; join them under "${slot}"`,
        );
      } else {
        contributed.set(slot, contribution);
      }
    }

    return {
      ...extension,
      ...(requires === undefined
        ? {}
        : {
            requires: requires.map((required) => {
              return resolve(source, "extension", required, currentExtensions);
            }),
          }),
      ...(contributes === undefined
        ? {}
        : { contributes: fromEntries([...contributed]) }),
    };
  });

  return {
    extensions: resolved,
    renamed,
    findings,
  };
}
