import { readFrom } from "#versions/forms/utils/readFrom.ts";
import type { Forms, Outcome, Reading } from "#versions/forms/types";

function countUnread(reading: Reading<unknown>): number {
  return reading.issues === undefined
    ? (reading.unknown ?? []).length
    : Number.POSITIVE_INFINITY;
}

/**
 * Reads a value stating no version from the form leaving the fewest of its fields
 * unknown, the newest among equals or when none reads it.
 */
export function recognise<Value>(
  forms: Forms<Value>,
  value: unknown,
): Outcome<Value> {
  const former = forms.former ?? [];

  let start = former.length;
  let fewest = countUnread(forms.current.read(value));

  for (const [age, form] of former.toReversed().entries()) {
    const unread = countUnread(form.read(value));

    if (unread >= fewest) {
      continue;
    }

    start = former.length - 1 - age;
    fewest = unread;
  }

  return readFrom(forms, start, value);
}
