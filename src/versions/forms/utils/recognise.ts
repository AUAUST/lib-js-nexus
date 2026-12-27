import { getPathKeys } from "#versions/forms/utils/getPathKeys.ts";
import type { FieldPath, Forms, Reading } from "#versions/forms/types";

function leavesUnknown(reading: Reading<unknown>, refused: FieldPath): boolean {
  const keys = getPathKeys(refused);

  return (reading.unknown ?? []).some((path) => {
    return getPathKeys(path).every((key, index) => keys[index] === key);
  });
}

function countUnread(reading: Reading<unknown>): number {
  return reading.issues === undefined
    ? (reading.unknown ?? []).length
    : Number.POSITIVE_INFINITY;
}

/**
 * Finds the form of a value stating no version: the one leaving the fewest
 * fields unknown, the newest among equals, never one ignoring a field the
 * current refuses.
 *
 * @returns The form's position among the former ones, their count standing
 * for the current one.
 */
export function recognise(forms: Forms<unknown>, value: unknown): number {
  const former = forms.former ?? [];
  const current = forms.current.read(value);
  const refused = (current.issues ?? []).map(({ path = [] }) => path);

  let start = former.length;
  let fewest = countUnread(current);

  // @debt a value the current form refuses as a whole, naming no field, can be taken for a former one ignoring a field the current knows
  for (const [age, form] of former.toReversed().entries()) {
    const reading = form.read(value);
    const unread = countUnread(reading);

    if (
      unread >= fewest ||
      refused.some((path) => leavesUnknown(reading, path))
    ) {
      continue;
    }

    start = former.length - 1 - age;
    fewest = unread;
  }

  return start;
}
