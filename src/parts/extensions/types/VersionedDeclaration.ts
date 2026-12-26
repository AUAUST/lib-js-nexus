import type { FormerForm } from "#parts/extensions/types/FormerForm.ts";
import type { Renamable } from "#parts/extensions/types/Renamable.ts";

/**
 * How a slot's name and contract change from one version to the next.
 */
export interface VersionedDeclaration extends Renamable {
  /**
   * The version of the entries' current form, as `<breaking>.<additive>`.
   *
   * @default "1.0"
   */
  readonly version?: string;
  /**
   * The forms entries had, oldest first, one per breaking version still read.
   *
   * @default none
   */
  readonly former?: readonly FormerForm[];
}
