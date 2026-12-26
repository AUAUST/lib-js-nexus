import type { StandardSchemaV1 } from "@standard-schema/spec";

export interface BucketSlotDeclaration<Entry> {
  readonly kind: "bucket";
  readonly entry?: StandardSchemaV1<unknown, Entry>;
}
