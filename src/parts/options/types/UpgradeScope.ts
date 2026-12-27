import type { OptionPath } from "#parts/options/types/OptionPath.ts";

/**
 * What the upgrade of a source's values depends on besides them.
 */
export interface UpgradeScope {
  /**
   * The name of the source.
   */
  readonly source: string;
  /**
   * The tool and its version, as messages name it.
   */
  readonly owner: string;
  /**
   * Whether the sources together give the option at a path, so that a value
   * lacking it is no former one.
   */
  isSupplied(path: OptionPath): boolean;
}
