import type { ExtensionShape } from "#parts/extensions/types/ExtensionShape.ts";

export type SlotOf<Extension extends ExtensionShape> = keyof NonNullable<
  Extension["contributes"]
> &
  string;
