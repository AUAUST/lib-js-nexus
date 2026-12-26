import type { ExtensionShape } from "#parts/extensions/types/ExtensionShape.ts";

export type KindOf<Extension extends ExtensionShape> = keyof NonNullable<
  Extension["owns"]
> &
  string;
