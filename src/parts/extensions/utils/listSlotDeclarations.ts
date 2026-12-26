import { flatMap } from "@auaust/toolkit/array";
import { entries, getOwn } from "@auaust/toolkit/object";

import type { ExtensionShape, SlotDeclaration } from "#parts/extensions/types";

/**
 * The slots `extensions` own, each with its declaration.
 */
export function listSlotDeclarations(
  extensions: readonly ExtensionShape[],
): readonly (readonly [slot: string, declaration: SlotDeclaration])[] {
  return flatMap(extensions, ({ owns = {} }) => {
    // @debt `ExtensionShape` types `owns` as `object`, so its slot declarations are read through a cast
    const slots = (
      (getOwn(owns, "slots") ?? {}) as Readonly<Record<string, SlotDeclaration>>
    );

    return entries(slots);
  });
}
