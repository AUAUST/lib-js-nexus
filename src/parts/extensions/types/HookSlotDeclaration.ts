import type { StandardSchemaV1 } from "@standard-schema/spec";

export interface HookSlotDeclaration<Entry> {
  readonly kind: "hook";
  readonly entry?: StandardSchemaV1<unknown, Entry>;
}
