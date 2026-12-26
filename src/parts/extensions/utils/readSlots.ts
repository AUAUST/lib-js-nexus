import { map } from "@auaust/toolkit/array";

import { readSlot } from "#parts/extensions/utils/readSlot.ts";
import type {
  DeclaredSlot,
  ExtensionShape,
  OwnedKinds,
  SlotDeclaration,
} from "#parts/extensions/types";

/**
 * Reads each slot declared, by name, reporting what its kind does not take.
 */
export function readSlots<Extension extends ExtensionShape>(
  kinds: OwnedKinds<Extension>,
): {
  readonly slots: ReadonlyMap<string, DeclaredSlot<Extension>>;
  readonly findings: readonly string[];
} {
  const findings: string[] = [];

  const slots = map(
    [...(kinds.get("slots")?.values() ?? [])],
    ({ key, declaration, owner }) => {
      // @debt the per-kind map erases a slot's declaration type, so it is cast back
      const slot = readSlot(
        key,
        owner,
        declaration as SlotDeclaration,
        findings,
      );

      return [key, slot] as const;
    },
  );

  return { slots: new Map(slots), findings };
}
