import { flatMap, map } from "@auaust/toolkit/array";

import { findClosestName } from "#parts/extensions/names/utils/findClosestName.ts";
import type { EntryName } from "#parts/extensions/names/types";

/**
 * The full name of the one of `entries` that `name`, with its scope or not,
 * likely misspells, if any.
 */
export function findClosestEntry(
  name: string,
  entries: readonly EntryName[],
): string | undefined {
  const closest = findClosestName(
    name,
    flatMap(entries, (entry) => [entry.full, entry.name]),
  );

  return map(
    entries.filter((entry) => {
      return entry.full === closest || entry.name === closest;
    }),
    ({ full }) => full,
  )[0];
}
