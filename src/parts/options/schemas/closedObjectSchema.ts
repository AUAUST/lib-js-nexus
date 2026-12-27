import {
  strictObject,
  type ObjectEntries,
  type StrictObjectIssue,
  type StrictObjectSchema,
} from "valibot";

import { isPlainObject } from "@auaust/toolkit";
import { keys } from "@auaust/toolkit/object";

import { suggestName } from "#versions/names";

function describeUnknownKeys(
  issue: StrictObjectIssue,
  known: readonly string[],
  hint: string | undefined,
): string {
  const input = issue.path?.[0].input;

  const unknown = isPlainObject(input)
    ? keys(input).filter((key) => !known.includes(key))
    : [String(issue.input)];

  const reasons = unknown.map((key) => {
    return `Unknown key "${key}"${suggestName(key, known)}`;
  });

  return [...reasons, ...(hint === undefined ? [] : [hint])].join(". ");
}

/**
 * Accepts an object of `entries` alone, naming each unknown key it rejects with
 * the one it likely means, followed by `hint`.
 */
export function closedObjectSchema<const Entries extends ObjectEntries>(
  entries: Entries,
  hint?: string,
): StrictObjectSchema<Entries, (issue: StrictObjectIssue) => string> {
  return strictObject(entries, (issue) => {
    return issue.expected === "never"
      ? describeUnknownKeys(issue, keys(entries), hint)
      : issue.message;
  });
}
