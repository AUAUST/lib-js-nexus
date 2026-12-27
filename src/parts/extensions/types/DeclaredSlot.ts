import type { EdgeDeclaration } from "#parts/extensions/types/EdgeDeclaration.ts";
import type { EntryShape } from "#parts/extensions/types/EntryShape.ts";
import type { SlotPolicy } from "#parts/extensions/types/SlotPolicy.ts";
import type { Contract, Package } from "#versions/contributions";
import type { Form } from "#versions/forms";

/**
 * A slot as its owner declares it, what its kind cannot state left empty.
 */
export interface DeclaredSlot<Extension> {
  readonly slot: string;
  readonly owner: Extension;
  /**
   * The package owning its contract, `undefined` when its declaration names none.
   */
  readonly package: Package | undefined;
  readonly formerNames: readonly string[];
  readonly policy: SlotPolicy;
  readonly stages: readonly string[] | undefined;
  readonly edges: boolean | EdgeDeclaration;
  readonly nameScope: string | undefined;
  /**
   * What reads its entries, `undefined` for a slot of functions or modules,
   * which carry no version.
   */
  readonly contract: Contract<EntryShape> | undefined;
  /**
   * What checks the entries of a slot without contract, taken as written.
   */
  readonly validator: Form<unknown> | undefined;
}
