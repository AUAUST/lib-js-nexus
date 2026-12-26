import type { FormSource } from "#versions/forms";

export interface HookSlotDeclaration<Entry> {
  readonly kind: "hook";
  readonly entry?: FormSource<Entry>;
}
