import { entries } from "@auaust/toolkit/object";

import { indexFormerNames } from "#versions/names";
import type { DeclarationEntries } from "#parts/options/types";

/**
 * Indexes the key of each option of an object by its former ones, with the
 * keys two options dispute.
 */
export function indexOptionNames(
  declarations: DeclarationEntries,
): ReturnType<typeof indexFormerNames> {
  return indexFormerNames(
    entries(declarations).map(([name, { formerNames }]) => {
      return {
        name,
        formerNames,
        label: `option "${name}"`,
      };
    }),
  );
}
