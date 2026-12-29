import { flatMap } from "@auaust/toolkit/array";

import { listSlotDeclarations } from "#parts/extensions/utils/listSlotDeclarations.ts";
import type { ExtensionShape, PackageSource } from "#parts/extensions/types";

/**
 * Lists the slots `extensions` open to packages, with where packages state them.
 */
export function listOpenedSlots(
  extensions: readonly ExtensionShape[],
): readonly (PackageSource & {
  readonly slot: string;
  readonly formerNames: readonly string[];
})[] {
  return flatMap(listSlotDeclarations(extensions), ([slot, declaration]) => {
    return "packages" in declaration && declaration.packages !== undefined
      ? [
          {
            slot,
            formerNames: declaration.formerNames ?? [],
            ...declaration.packages,
          },
        ]
      : [];
  });
}
