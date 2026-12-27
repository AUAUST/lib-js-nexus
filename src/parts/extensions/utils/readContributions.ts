import { isArray, isObject } from "@auaust/toolkit";
import { entries, fromEntries } from "@auaust/toolkit/object";

import { takeFormerNames } from "#parts/extensions/names";
import { describeContractError } from "#parts/extensions/utils/describeContractError.ts";
import { readContribution, type Finding } from "#versions/contributions";
import type {
  DeclaredSlot,
  EntryShape,
  ExtensionShape,
} from "#parts/extensions/types";

function partObjects(entries: readonly unknown[]) {
  const [positions = [], others = []] = [true, false].map((expected) => {
    return [...entries.keys()].filter((position) => {
      return isObject(entries[position]) === expected;
    });
  });

  return { positions, others };
}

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
  /**
   * The former names entries state, by entry read.
   */
  readonly formerNames: ReadonlyMap<EntryShape, readonly string[]>;
  readonly reported: readonly Finding[];
  /**
   * What no version explains.
   */
  readonly findings: readonly string[];
} {
  const reported: Finding[] = [];
  const findings = new Set<string>();
  // @debt keyed by entry object, two entries an upgrade returns as one object share the names of the last
  const formerNames = new Map<EntryShape, readonly string[]>();

  function read(
    extension: Extension,
    slot: string,
    written: unknown,
  ): readonly EntryShape[] {
    const declared = slots.get(slot);

    const {
      contributed,
      formerNames: stated,
      malformed,
    } = takeFormerNames(written);

    const isLeftOut = leavesOut(extension, slot);

    if (!isLeftOut) {
      for (const position of malformed) {
        findings.add(
          `${extension.name}'s entry ${position} in slot "${slot}" states \`formerNames\` that are no list of names`,
        );
      }
    }

    function keepNames(
      read: readonly EntryShape[],
      positionOf: (index: number) => number | undefined,
    ): readonly EntryShape[] {
      for (const [index, entry] of read.entries()) {
        const names = stated[positionOf(index) ?? -1];

        if (names !== undefined) {
          formerNames.set(entry, names);
        }
      }

      return read;
    }

    if (declared?.contract === undefined) {
      if (isArray(contributed)) {
        const { positions, others } = partObjects(contributed);

        if (!isLeftOut) {
          for (const position of others) {
            findings.add(
              `${extension.name}'s entry ${position} in slot "${slot}" is no object`,
            );
          }
        }

        return keepNames(
          positions.map((position): EntryShape => contributed[position]),
          (index) => positions[index],
        );
      }

      if (declared !== undefined && !isLeftOut) {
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

      if (!isLeftOut) {
        reported.push(...reading.findings);
      }

      return keepNames(reading.entries, (index) => reading.positions[index]);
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
    formerNames,
    reported,
    findings: [...findings],
  };
}
