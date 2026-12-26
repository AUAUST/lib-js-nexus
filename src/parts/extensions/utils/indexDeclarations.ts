import { flatMap, map } from "@auaust/toolkit/array";
import { entries, freeze } from "@auaust/toolkit/object";

import type {
  ExtensionShape,
  OwnedDeclaration,
  OwnedKinds,
} from "#parts/extensions/types";

/**
 * Indexes what `extensions` own, reporting each key two of them own.
 */
export function indexDeclarations<Extension extends ExtensionShape>(
  extensions: readonly Extension[],
): {
  readonly kinds: OwnedKinds<Extension>;
  readonly findings: readonly string[];
} {
  const findings: string[] = [];

  const declared = flatMap(extensions, (owner) => {
    // @debt `ExtensionShape` types `owns` as `object`, so its declarations are read through a cast
    const owns = (
      (owner.owns ?? {}) as Readonly<
        Record<string, Readonly<Record<string, unknown>>>
      >
    );

    return flatMap(entries(owns), ([kind, owned]) => {
      return map(entries(owned), ([key, declaration]) => {
        return {
          kind,
          owned: freeze({
            key,
            declaration,
            owner,
          }),
        };
      });
    });
  });

  const kinds = map(
    [...Map.groupBy(declared, ({ kind }) => kind)],
    ([kind, members]) => {
      const declarations = new Map<
        string,
        OwnedDeclaration<Extension, unknown>
      >();

      for (const { owned } of members) {
        const existing = declarations.get(owned.key);

        if (existing === undefined) {
          declarations.set(owned.key, owned);
        } else {
          findings.push(
            `"${owned.key}" in ${kind} is owned by both ${existing.owner.name} and ${owned.owner.name}`,
          );
        }
      }

      return [kind, declarations] as const;
    },
  );

  return { kinds: new Map(kinds), findings };
}
