import type { StandardSchemaV1 } from "@standard-schema/spec";

import type { EdgeDeclaration } from "#parts/extensions/types/EdgeDeclaration.ts";
import type { SlotPolicy } from "#parts/extensions/types/SlotPolicy.ts";

/**
 * A slot as its owner declares it, what its kind cannot state left empty.
 */
export interface DeclaredSlot<Extension> {
  readonly slot: string;
  readonly owner: Extension;
  readonly policy: SlotPolicy;
  readonly stages: readonly string[] | undefined;
  readonly edges: boolean | EdgeDeclaration;
  readonly nameScope: string | undefined;
  readonly validator: StandardSchemaV1 | undefined;
}
