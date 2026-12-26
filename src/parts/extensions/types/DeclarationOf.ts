import type { ExtensionShape } from "#parts/extensions/types/ExtensionShape.ts";
import type { KindOf } from "#parts/extensions/types/KindOf.ts";

export type DeclarationOf<
  Extension extends ExtensionShape,
  Kind extends KindOf<Extension>,
> = NonNullable<NonNullable<Extension["owns"]>[Kind]>[keyof NonNullable<
  NonNullable<Extension["owns"]>[Kind]
>];
