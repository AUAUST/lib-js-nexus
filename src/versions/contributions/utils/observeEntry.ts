import { toMessage } from "@auaust/toolkit/error";

import {
  renderFieldPath,
  type FieldPath,
  type Issue,
  type Outcome,
  type UnreadFields,
} from "#versions/forms";
import type { Observation } from "#versions/contributions/types";

function renderIssues(issues: readonly Issue[]): string {
  return issues
    .map(({ message, path = [] }) => {
      const field = renderFieldPath(path);

      return field === "" ? message : `\`${field}\`: ${message}`;
    })
    .join("; ");
}

function observeRefusal(
  outcome: Outcome<unknown>,
  position: number,
  writer: Observation["update"],
): readonly Observation[] {
  const subject = String(position);
  const name = `entry ${String(position + 1)}`;

  switch (outcome.status) {
    case "unreadable": {
      return [
        {
          kind: "unreadable",
          subject,
          reason: `${name} is refused, ${renderIssues(outcome.issues)}`,
          update: writer,
        },
      ];
    }

    case "misupgraded": {
      return [
        {
          kind: "misupgraded",
          subject,
          reason: `${name} is refused, its upgrade giving what the next version cannot read, ${renderIssues(outcome.issues)}`,
          update: "owner",
        },
      ];
    }

    case "failed": {
      return [
        {
          kind: "misupgraded",
          subject,
          reason: `${name} is refused, its upgrade failing: ${toMessage(outcome.cause)}`,
          update: "owner",
        },
      ];
    }

    case "stopped": {
      const { fact, statedIn } = outcome.lacks;

      return [
        {
          kind: "stopped",
          subject,
          reason: `${name} is refused, its upgrade lacking ${fact}, to state in \`${statedIn}\``,
          update: "contributor",
        },
      ];
    }

    case "read": {
      return [];
    }
  }
}

function nameUnread(path: FieldPath): {
  readonly subject: string;
  readonly named: string;
} {
  const field = renderFieldPath(path);

  return {
    subject: field,
    named: field === "" ? "what an entry holds" : `the field \`${field}\``,
  };
}

function observeUnread(
  { unknown, lost }: UnreadFields,
  writer: Observation["update"],
): readonly Observation[] {
  return [
    ...unknown.map(nameUnread).map(({ subject, named }): Observation => {
      return {
        kind: "unknown",
        subject,
        reason: `${named} is unknown and ignored`,
        update: writer,
      };
    }),
    ...lost.map(nameUnread).map(({ subject, named }): Observation => {
      return {
        kind: "lost",
        subject,
        reason: `${named} is lost in an upgrade`,
        update: "owner",
      };
    }),
  ];
}

/**
 * States what an entry's reading left to report.
 *
 * @param outcome - What became of the entry.
 * @param position - The entry's position in its contribution.
 * @param isNewer - Whether the contribution is written for a later addition than
 * its reader knows, which may explain what the reader does not.
 */
export function observeEntry(
  outcome: Outcome<unknown>,
  position: number,
  isNewer: boolean,
): readonly Observation[] {
  const writer = isNewer ? "owner" : "contributor";

  return [
    ...observeRefusal(outcome, position, writer),
    ...observeUnread(outcome, writer),
  ];
}
