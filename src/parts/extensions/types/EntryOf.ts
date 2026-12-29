import type { EntryShape } from "#parts/extensions/types/EntryShape.ts";
import type { ExtensionShape } from "#parts/extensions/types/ExtensionShape.ts";
import type { SlotOf } from "#parts/extensions/types/SlotOf.ts";
import type { Contribution } from "#versions/contributions";

/**
 * The entry a slot takes, `never` where `contributes` types it otherwise.
 */
export type EntryOf<
  Extension extends ExtensionShape,
  Slot extends SlotOf<Extension>,
> = NonNullable<
  NonNullable<Extension["contributes"]>[Slot]
> extends Contribution<infer Entry extends EntryShape>
  ? Entry
  : never;
