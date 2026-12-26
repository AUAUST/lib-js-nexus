import { openContribution } from "#versions/contributions/utils/openContribution.ts";
import { readContribution } from "#versions/contributions/utils/readContribution.ts";
import { resolveAcceptedRange } from "#versions/contributions/utils/resolveAcceptedRange.ts";
import type { Contract, Contribution } from "#versions/contributions/types";

/**
 * Checks that a place reads each version it accepts, for its owner's tests. An
 * upgrade stopping for a fact it lacks passes.
 *
 * @param contract - The place its owner declares.
 * @param samples - Contributions as packages wrote them, one or more per breaking
 * version accepted, never edited once published.
 * @returns What fails, one sentence each; none when every sample reads whole.
 * @throws {TypeError} When the contract's own version is malformed, or lower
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
    return readContribution(contract, contract.owner, sample)
      .findings.filter(({ kind }) => {
        return kind !== "upgraded" && kind !== "stopped";
      })
      .map(({ written, reason }) => {
        return `\`${contract.place}\` at version ${contract.version} no longer reads its sample of version ${written} whole: ${reason}`;
      });
  });

  return [...missing, ...failures];
}
