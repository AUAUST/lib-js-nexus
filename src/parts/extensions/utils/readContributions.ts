import { isArray } from "@auaust/toolkit";
import { entries, fromEntries } from "@auaust/toolkit/object";

import { describeContractError } from "#parts/extensions/utils/describeContractError.ts";
import { readContribution, type Finding } from "#versions/contributions";
import type {
  DeclaredSlot,
  EntryShape,
  ExtensionShape,
} from "#parts/extensions/types";

/**
 * Reads what each of `extensions` contributes to the current form of its slot.
 */
export function readContributions<Extension extends ExtensionShape>(
  extensions: readonly Extension[],
  slots: ReadonlyMap<string, DeclaredSlot<Extension>>,
  {
    leavesOut,
  }: {
    /**
     * Whether the project takes nothing of a slot from an extension, whose
     * contribution then reports nothing.
     */
    leavesOut(extension: Extension, slot: string): boolean;
  },
): {
  /**
   * The extensions, each contributing the lists of entries read.
   */
  readonly extensions: readonly Extension[];
  readonly reported: readonly Finding[];
  /**
   * What no version explains.
   */
  readonly findings: readonly string[];
} {
  const reported: Finding[] = [];
  const findings = new Set<string>();

  function read(
    extension: Extension,
    slot: string,
    contributed: unknown,
  ): readonly EntryShape[] {
    const declared = slots.get(slot);

    if (declared?.contract === undefined) {
      if (isArray(contributed)) {
        return contributed;
      }

      if (declared !== undefined && !leavesOut(extension, slot)) {
        findings.add(
          `${extension.name} contributes to slot "${slot}" something else than a list, all a slot of functions or modules takes`,
        );
      }

      return [];
    }

    try {
      const reading = readContribution(
        declared.contract,
        extension,
        contributed,
      );

      if (!leavesOut(extension, slot)) {
        reported.push(...reading.findings);
      }

      return reading.entries;
    } catch (error) {
      findings.add(describeContractError(slot, declared.owner, error));

      return [];
    }
  }

  const current = extensions.map((extension) => {
    return extension.contributes === undefined
      ? extension
      : {
          ...extension,
          contributes: fromEntries(
            entries(extension.contributes)
              .filter(([, contributed]) => contributed !== undefined)
              .map(([slot, contributed]) => {
                return [slot, read(extension, slot, contributed)] as const;
              }),
          ),
        };
  });

  return {
    extensions: current,
    reported,
    findings: [...findings],
  };
}
