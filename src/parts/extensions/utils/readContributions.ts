import { isArray, isObject } from "@auaust/toolkit";
import { entries, fromEntries } from "@auaust/toolkit/object";

import { takeFormerNames } from "#parts/extensions/names";
import { describeContractError } from "#parts/extensions/utils/describeContractError.ts";
import {
  readContribution,
  type ContributionReading,
  type Finding,
} from "#versions/contributions";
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
 * The refusals of `reading` the tool stops on, and the `malformed` positions
 * worth reporting beside them, not those of entries it goes on without.
 */
function judgeRefusals(
  { findings, positions }: ContributionReading<EntryShape>,
  malformed: readonly number[],
  leavesOutRefused: (refusal: Finding) => boolean,
) {
  const refusals = findings.filter(({ severity }) => severity === "refusal");
  const stopping = refusals.filter((refusal) => !leavesOutRefused(refusal));

  return {
    stopping,
    malformed: stopping.length === refusals.length
      ? malformed
      : malformed.filter((position) => positions.includes(position)),
  };
}

/**
 * Reads what each of `extensions` contributes to the current form of its slot.
 */
export function readContributions<Extension extends ExtensionShape>(
  extensions: readonly Extension[],
  slots: ReadonlyMap<string, DeclaredSlot<Extension>>,
  {
    leavesOut,
    leavesOutRefused,
  }: {
    /**
     * Whether the project takes nothing of a slot from an extension, whose
     * contribution then reports nothing.
     */
    leavesOut(extension: Extension, slot: string): boolean;
    /**
     * Whether the tool goes on without what a finding refuses.
     */
    leavesOutRefused(refusal: Finding): boolean;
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
   * The refusals among `reported` the tool does not go on without.
   */
  readonly stopping: readonly Finding[];
  /**
   * What no version explains.
   */
  readonly findings: readonly string[];
} {
  const reported: Finding[] = [];
  const stopping: Finding[] = [];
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

    function reportMalformed(positions: readonly number[]): void {
      if (isLeftOut) {
        return;
      }

      for (const position of positions) {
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
      reportMalformed(malformed);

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

    let reading: ContributionReading<EntryShape>;

    try {
      reading = readContribution(declared.contract, extension, contributed);
    } catch (error) {
      reportMalformed(malformed);
      findings.add(describeContractError(declared, error));

      return [];
    }

    if (!isLeftOut) {
      const judged = judgeRefusals(reading, malformed, leavesOutRefused);

      reported.push(...reading.findings);
      stopping.push(...judged.stopping);
      reportMalformed(judged.malformed);
    }

    const { entries: kept, positions: keptPositions } = reading;

    return keepNames(kept, (index) => keptPositions[index]);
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
    stopping,
    findings: [...findings],
  };
}
