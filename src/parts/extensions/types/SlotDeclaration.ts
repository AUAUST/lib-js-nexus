import type { BucketSlotDeclaration } from "#parts/extensions/types/BucketSlotDeclaration.ts";
import type { HookSlotDeclaration } from "#parts/extensions/types/HookSlotDeclaration.ts";
import type { ListSlotDeclaration } from "#parts/extensions/types/ListSlotDeclaration.ts";

/**
 * How a slot takes entries, `kind` stating its policy, `list` by default.
 */
export type SlotDeclaration<Entry = unknown> =
  | ListSlotDeclaration<Entry>
  | BucketSlotDeclaration<Entry>
  | HookSlotDeclaration<Entry>;
