import { getPathKeys } from "#versions/forms/utils/getPathKeys.ts";
import type { Forms, Reading } from "#versions/forms/types";

function startsWith(
  keys: readonly string[],
  start: readonly string[],
): boolean {
  return start.every((key, index) => keys[index] === key);
}

/**
 * Whether `reading` ignores a field that the current form knows and refuses,
 * alone or with the others of the value holding it.
 */
function ignoresRefused(
  reading: Reading<unknown>,
  current: Reading<unknown>,
): boolean {
  const unknown = (current.unknown ?? []).map(getPathKeys);

  return (reading.unknown ?? []).map(getPathKeys).some((ignored) => {
    return (current.issues ?? []).some(({ path = [], isWhole = false }) => {
      const refused = getPathKeys(path);

      return (
        startsWith(refused, ignored) ||
        (isWhole &&
          startsWith(ignored, refused) &&
          !unknown.some((left) => startsWith(ignored, left)))
      );
    });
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

  let start = former.length;
  let fewest = countUnread(current);

  for (const [age, form] of former.toReversed().entries()) {
    const reading = form.read(value);
    const unread = countUnread(reading);

    if (unread >= fewest || ignoresRefused(reading, current)) {
      continue;
    }

    start = former.length - 1 - age;
    fewest = unread;
  }

  return start;
}
