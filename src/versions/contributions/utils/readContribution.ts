import { uniqueBy } from "@auaust/toolkit/iterable";

import { createFinding } from "#versions/contributions/utils/createFinding.ts";
import { observeEntry } from "#versions/contributions/utils/observeEntry.ts";
import { openContribution } from "#versions/contributions/utils/openContribution.ts";
import { resolveAcceptedRange } from "#versions/contributions/utils/resolveAcceptedRange.ts";
import { readFrom } from "#versions/forms";
import type {
  Contract,
  ContributionReading,
  Contributor,
  Observation,
} from "#versions/contributions/types";

function observeMissingEssentials(
  essential: readonly string[],
  observations: readonly Observation[],
): readonly Observation[] {
  const unread = observations.filter(({ kind, subject = "" }) => {
    return (
      (kind === "unknown" || kind === "lost") &&
      essential.some((field) => {
        return (
          subject === "" || field === subject || field.startsWith(`${subject}.`)
        );
      })
    );
  });

  if (unread.length === 0) {
    return [];
  }

  const fields = [...new Set(unread.map(({ subject = "" }) => subject))];

  return [
    {
      kind: "essential",
      subject: fields.join(),
      reason: `it is refused, needing what is unknown or lost in an upgrade: ${fields
        .map((field) => {
          return field === "" ? "what an entry holds" : `\`${field}\``;
        })
        .join(", ")}`,
      update: unread.some(({ update }) => update === "owner")
        ? "owner"
        : "contributor",
    },
  ];
}

/**
 * Reads what a package contributes to a place, whichever version of its contract
 * it was written for.
 *
 * @param contract - The place, as its installed owner declares it.
 * @param contributor - Who contributes it.
 * @param contribution - What it contributes, as published.
 * @throws {ContractError} When the contract's own version is malformed, or lower
 * than its former forms make it.
 */
export function readContribution<Entry>(
  contract: Contract<Entry>,
  contributor: Contributor,
  contribution: unknown,
): ContributionReading<Entry> {
  const { oldest, current } = resolveAcceptedRange(contract);
  const { written, content, observations } = openContribution(contribution);

  function report(
    read: readonly { readonly value: Entry; readonly position: number }[],
    reported: readonly Observation[],
  ): ContributionReading<Entry> {
    const findings = reported.map((observation) => {
      return createFinding(contract, contributor, written, observation);
    });

    return {
      entries: read.map(({ value }) => value),
      positions: read.map(({ position }) => position),
      findings: [...uniqueBy(findings, ({ key }) => key)],
    };
  }

  if (content === undefined) {
    return report([], observations);
  }

  const { version, essential, entries } = content;

  if (version.breaking > current.breaking) {
    return report(
      [],
      [
        {
          kind: "newer",
          reason: "it is refused, a breaking change newer than its reader",
          update: "owner",
        },
      ],
    );
  }

  if (version.breaking < oldest) {
    return report(
      [],
      [
        {
          kind: "dropped",
          reason: `it is refused, versions before ${String(oldest)}.0 being no longer read`,
          update: "contributor",
        },
      ],
    );
  }

  const isNewer = (
    version.breaking === current.breaking && version.additive > current.additive
  );

  const outcomes = entries.map((entry) => {
    return readFrom(contract, version.breaking - oldest, entry);
  });

  const entryObservations = outcomes.flatMap((outcome, position) => {
    return observeEntry(outcome, position, isNewer);
  });

  const missing = observeMissingEssentials(essential, entryObservations);

  if (missing.length > 0) {
    return report([], missing);
  }

  const read: { readonly value: Entry; readonly position: number }[] = [];

  for (const [position, outcome] of outcomes.entries()) {
    if (outcome.status === "read") {
      read.push({ value: outcome.value, position });
    }
  }

  const upgraded: readonly Observation[] = (
    read.length > 0 && version.breaking < current.breaking
  )
    ? [
        {
          kind: "upgraded",
          reason: "it is read through upgrades",
          update: "contributor",
        },
      ]
    : [];

  return report(read, [...observations, ...entryObservations, ...upgraded]);
}
