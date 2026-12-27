import { isArray } from "@auaust/toolkit/array";

import { getAtPath } from "#versions/forms/utils/getAtPath.ts";
import { getPathKeys } from "#versions/forms/utils/getPathKeys.ts";
import type { Forms, Reading } from "#versions/forms/types";

function startsWith(
  keys: readonly string[],
  start: readonly string[],
): boolean {
  return start.every((key, index) => keys[index] === key);
}

/**
 * How many items `output` keeps of the list `value` holds at `path`, `undefined`
 * unless it drops some.
 */
function countKeptItems(
  value: unknown,
  output: unknown,
  path: readonly string[],
): number | undefined {
  const written = getAtPath(value, path);
  const kept = getAtPath(output, path);

  return isArray(written) && isArray(kept) && kept.length < written.length
    ? kept.length
    : undefined;
}

/**
 * Whether `reading` ignores a field of `value` that the current form knows and
 * refuses, alone or with the others of the value holding it.
 */
function ignoresRefused(
  value: unknown,
  reading: Reading<unknown>,
  current: Reading<unknown>,
): boolean {
  if (reading.issues !== undefined) {
    return false;
  }

  const unknown = (current.unknown ?? []).map(getPathKeys);

  return (reading.unknown ?? []).map(getPathKeys).some((ignored) => {
    const kept = countKeptItems(value, reading.value, ignored);

    return (current.issues ?? []).some(({ path = [], isWhole = false }) => {
      const refused = getPathKeys(path);

      const isIgnored = (
        startsWith(refused, ignored) &&
        (kept === undefined || Number(refused[ignored.length]) >= kept)
      );

      return (
        isIgnored ||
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

    if (unread >= fewest || ignoresRefused(value, reading, current)) {
      continue;
    }

    start = former.length - 1 - age;
    fewest = unread;
  }

  return start;
}
