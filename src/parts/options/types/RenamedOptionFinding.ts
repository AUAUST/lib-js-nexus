import type { OptionPath } from "#parts/options/types/OptionPath.ts";
import type { RenamedFinding } from "#versions/names";

/**
 * An option a source still states under a former key.
 */
export interface RenamedOptionFinding extends RenamedFinding {
  /**
   * The option, by its current key.
   */
  readonly option: OptionPath;
}
