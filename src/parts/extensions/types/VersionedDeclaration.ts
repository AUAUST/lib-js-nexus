import type { ContractDeclaration } from "#parts/extensions/types/ContractDeclaration.ts";
import type { FormerForm } from "#parts/extensions/types/FormerForm.ts";

/**
 * How a slot's name and contract change from one version to the next.
 */
export interface VersionedDeclaration extends ContractDeclaration {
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
