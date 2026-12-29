import type { ExtensionShape } from "#parts/extensions/types/ExtensionShape.ts";

/**
 * The slots an extension type contributes to, by name.
 */
export type SlotOf<Extension extends ExtensionShape> = keyof NonNullable<
  Extension["contributes"]
> &
  string;
