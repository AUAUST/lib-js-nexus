import type { Renamable } from "#parts/extensions/types/Renamable.ts";
import type { FormSource } from "#versions/forms";

export interface HookSlotDeclaration<Entry> extends Renamable {
  readonly kind: "hook";
  readonly entry?: FormSource<Entry>;
}
