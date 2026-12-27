import { isPlainObject } from "@auaust/toolkit/object";

import { openContribution } from "#versions/contributions/utils/openContribution.ts";
import { readContribution } from "#versions/contributions/utils/readContribution.ts";
import { resolveAcceptedRange } from "#versions/contributions/utils/resolveAcceptedRange.ts";
import type { Contract, Contribution } from "#versions/contributions/types";

const plantedField = "plantedByCheckSamples";

function hidesUnknownFields(
  contract: Contract<unknown>,
  {
    version,
    entries,
  }: { readonly version: string; readonly entries: readonly unknown[] },
): boolean {
  // @debt a nested object hiding its unknown fields passes: planting there would break records, whose keys are data
  const planted = entries
    .filter((entry) => {
      return isPlainObject(entry);
    })
    .map((entry) => {
      return { ...entry, [plantedField]: true };
    });

  return planted.some((entry) => {
    const { findings } = readContribution(
      contract,
      { name: contract.owner.name },
      { version, entries: [entry] },
    );

    return !findings.some(({ kind, reason }) => {
      return kind === "unknown" && reason.includes(plantedField);
    });
  });
}

function checkSample(
  contract: Contract<unknown>,
  sample: Contribution<unknown>,
): readonly string[] {
  const failed = readContribution(
    contract,
    { name: contract.owner.name },
    sample,
  ).findings.filter(({ kind }) => {
    return kind !== "upgraded" && kind !== "stopped";
  });

  if (failed.length > 0) {
    return failed.map(({ written, reason }) => {
      return `\`${contract.place}\` at version ${contract.version} no longer reads its sample of version ${written} whole: ${reason}`;
    });
  }

  const { written, content } = openContribution(sample);

  if (
    content === undefined ||
    !hidesUnknownFields(contract, {
      version: written,
      entries: content.entries,
    })
  ) {
    return [];
  }

  return [
    `\`${contract.place}\` at version ${contract.version} does not name a field unknown to its version ${written}: the form must read the entry and leave that field out`,
  ];
}

/**
 * Checks that a place reads each version it accepts and names what it does not
 * know, for its owner's tests. An upgrade stopping for a fact it lacks passes.
 *
 * @param contract - The place its owner declares.
 * @param samples - Contributions as packages wrote them, one or more per breaking
 * version accepted, never edited once published.
 * @returns What fails, one sentence each; none when every sample reads whole.
 * @throws {ContractError} When the contract's own version is malformed, or lower
 * than its former forms make it.
 */
export function checkSamples(
  contract: Contract<unknown>,
  samples: readonly Contribution<unknown>[],
): readonly string[] {
  const { oldest, current } = resolveAcceptedRange(contract);

  const sampled = new Set(
    samples.map((sample) => {
      return openContribution(sample).content?.version.breaking;
    }),
  );

  const missing: string[] = [];

  for (let breaking = oldest; breaking <= current.breaking; breaking += 1) {
    if (!sampled.has(breaking)) {
      missing.push(
        `\`${contract.place}\` accepts version ${String(breaking)} without a sample of it`,
      );
    }
  }

  const failures = samples.flatMap((sample) => {
    return checkSample(contract, sample);
  });

  return [...missing, ...failures];
}
