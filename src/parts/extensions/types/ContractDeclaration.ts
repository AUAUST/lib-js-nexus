import type { Renamable } from "#parts/extensions/types/Renamable.ts";
import type { Package } from "#versions/contributions";

/**
 * What a slot goes by, and who owns the contract its entries follow.
 */
export interface ContractDeclaration extends Renamable {
  /**
   * The package owning the slot's contract, named in findings and updated
   * when it is at fault.
   *
   * @default The package of the extension opening the slot.
   */
  readonly package?: Required<Package>;
}
