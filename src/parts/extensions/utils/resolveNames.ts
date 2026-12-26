import { map } from "@auaust/toolkit/array";

import { resolveChoices } from "#parts/extensions/choices";
import { indexFormerNames } from "#parts/extensions/names";
import { resolveReferences } from "#parts/extensions/utils/resolveReferences.ts";
import type {
  DeclaredSlot,
  ExtensionShape,
  StatedChoice,
} from "#parts/extensions/types";

/**
 * Brings to current names every extension and slot `listed` and `choices` refer
 * to, reporting each name two of them dispute.
 */
export function resolveNames<Extension extends ExtensionShape>(
  listed: readonly Extension[],
  slots: ReadonlyMap<string, DeclaredSlot<Extension>>,
  choices: ReadonlyMap<string, StatedChoice>,
) {
  const extensions = indexFormerNames(
    map(listed, ({ name, formerNames }) => {
      return {
        name,
        formerNames,
        label: `extension "${name}"`,
      };
    }),
  );

  const owned = indexFormerNames(
    map([...slots.values()], ({ slot, owner, formerNames }) => {
      return {
        name: slot,
        formerNames,
        label: `slot "${slot}" of ${owner.name}`,
      };
    }),
  );

  const current = {
    currentExtensions: extensions.currentNames,
    currentSlots: owned.currentNames,
  };

  const chosen = resolveChoices(choices, current);
  const referring = resolveReferences(listed, current);

  return {
    extensions: referring.extensions,
    choices: chosen.choices,
    currentExtensions: current.currentExtensions,
    renamedInChoices: chosen.renamed,
    renamedInExtensions: referring.renamed,
    /**
     * Each extension or slot the choices state by two names.
     */
    misnamed: chosen.findings,
    findings: [
      ...extensions.disputes,
      ...owned.disputes,
      ...referring.findings,
    ],
  };
}
