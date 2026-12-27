import { getAtPath } from "#parts/options/utils/getAtPath.ts";
import { getMerge } from "#parts/options/utils/getMerge.ts";
import { mergeLayers } from "#parts/options/utils/mergeLayers.ts";
import { omitOverridden } from "#parts/options/utils/omitOverridden.ts";
import { upgradeValue } from "#parts/options/utils/upgradeValue.ts";
import type { Declaration } from "#parts/options/ports";
import type {
  OptionPath,
  OptionSource,
  UpgradedSource,
  UpgradedValue,
  UpgradeScope,
} from "#parts/options/types";

/**
 * Brings each of `sources` to the current names and forms, one lacking only what
 * others give being kept as written.
 */
export function upgradeSources(
  declaration: Declaration<unknown, unknown, never>,
  {
    owner,
    root,
    sources,
  }: Pick<UpgradeScope, "owner"> & {
    readonly root: OptionPath;
    readonly sources: readonly OptionSource[];
  },
): readonly UpgradedSource[] {
  function upgrade(
    isSupplied: UpgradeScope["isSupplied"],
  ): readonly (OptionSource & UpgradedValue)[] {
    return sources.map((source) => {
      return {
        ...source,
        ...upgradeValue(declaration, source.value, root, {
          source: source.name,
          owner,
          isSupplied,
        }),
      };
    });
  }

  const together = mergeLayers(
    getMerge(declaration),
    omitOverridden(
      declaration,
      upgrade(() => true).map(({ value }) => value),
    ),
    { path: root },
  );

  const upgraded = upgrade((path) => {
    return getAtPath(together, path.slice(root.length)) !== undefined;
  });

  const counted = omitOverridden(
    declaration,
    upgraded.map(({ value }) => value),
  );

  return upgraded.map((source, index) => {
    return { ...source, counted: counted[index] };
  });
}
