import { getAtPath } from "#parts/options/utils/getAtPath.ts";
import { getMerge } from "#parts/options/utils/getMerge.ts";
import { mergeLayers } from "#parts/options/utils/mergeLayers.ts";
import { upgradeValue } from "#parts/options/utils/upgradeValue.ts";
import type { Declaration } from "#parts/options/ports";
import type {
  OptionPath,
  OptionSource,
  UpgradedSource,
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
  ): readonly UpgradedSource[] {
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
    upgrade(() => true).map(({ value }) => value),
    { path: root },
  );

  return upgrade((path) => {
    return getAtPath(together, path.slice(root.length)) !== undefined;
  });
}
