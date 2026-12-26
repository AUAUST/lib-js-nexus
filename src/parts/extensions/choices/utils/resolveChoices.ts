import { isBoolean } from "@auaust/toolkit";
import { entries, fromEntries } from "@auaust/toolkit/object";

import { createRenamedFinding } from "#parts/extensions/names";
import type { ResolvedChoice } from "#parts/extensions/choices/types";
import type {
  RenamedFinding,
  SlotChoice,
  StatedChoice,
} from "#parts/extensions/types";

/**
 * Brings to current names the extensions and slots the project's choices name.
 */
export function resolveChoices(
  choices: ReadonlyMap<string, StatedChoice>,
  {
    currentExtensions,
    currentSlots,
  }: {
    /**
     * The current name of each former one.
     */
    currentExtensions: ReadonlyMap<string, string>;
    currentSlots: ReadonlyMap<string, string>;
  },
): {
  readonly choices: ReadonlyMap<string, ResolvedChoice>;
  readonly renamed: readonly RenamedFinding[];
  /**
   * Each extension or slot stated by two of its names.
   */
  readonly findings: readonly string[];
} {
  const resolved = new Map<string, ResolvedChoice>();
  const renamed: RenamedFinding[] = [];
  const findings: string[] = [];

  function resolveSlots({ statement, choice }: StatedChoice): ResolvedChoice {
    const writtenSlots = new Map<string, string>();

    if (isBoolean(choice)) {
      return {
        statement,
        choice,
        writtenSlots,
      };
    }

    const slots = new Map<string, SlotChoice>();

    for (const [written, slotChoice] of entries(choice)) {
      if (slotChoice === undefined) {
        continue;
      }

      const slot = currentSlots.get(written) ?? written;

      if (slot !== written) {
        writtenSlots.set(slot, written);

        renamed.push(
          createRenamedFinding({
            source: statement,
            subject: "slot",
            former: written,
            current: slot,
          }),
        );
      }

      if (slots.has(slot)) {
        findings.push(
          `${statement} states twice what to take of the slot "${slot}", by a former name too; join them under "${slot}"`,
        );
      } else {
        slots.set(slot, slotChoice);
      }
    }

    return {
      statement,
      choice: fromEntries([...slots]),
      writtenSlots,
    };
  }

  for (const [written, stated] of choices) {
    const name = currentExtensions.get(written) ?? written;

    if (name !== written) {
      renamed.push(
        createRenamedFinding({
          source: stated.statement,
          subject: "extension",
          former: written,
          current: name,
        }),
      );
    }

    const first = resolved.get(name);

    if (first === undefined) {
      resolved.set(name, resolveSlots(stated));
    } else {
      findings.push(
        `${first.statement} and ${stated.statement} both state what to take of "${name}"; join them in one`,
      );
    }
  }

  return {
    choices: resolved,
    renamed,
    findings,
  };
}
