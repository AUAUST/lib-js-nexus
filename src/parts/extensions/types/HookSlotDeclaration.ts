import type { ContractDeclaration } from "#parts/extensions/types/ContractDeclaration.ts";
import type { FormSource } from "#versions/forms";

export interface HookSlotDeclaration<Entry> extends ContractDeclaration {
  readonly kind: "hook";
  /**
   * Checks each entry, which reaches the tool as written, losing nothing.
   */
  readonly entry?: FormSource<Entry>;
}
