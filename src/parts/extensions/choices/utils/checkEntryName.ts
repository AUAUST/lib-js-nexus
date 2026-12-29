import { flatMap, isNonEmptyArray, map } from "@auaust/toolkit/array";

import {
  findClosestEntry,
  findNamedEntries,
  type EntryNames,
} from "#parts/extensions/names";
import { formatNames } from "#parts/extensions/utils/formatNames.ts";
import { formatSuggestion } from "#versions/names";

/**
 * Tells why `key` names no single entry of a slot, `undefined` when it does.
 */
export function checkEntryName(
  key: string,
  slots: readonly (readonly EntryNames[])[],
): string | undefined {
  const matching = map(slots, (names) => findNamedEntries(names, key));

  if (!matching.some((names) => isNonEmptyArray(names))) {
    const known = flatMap(slots, (names) => names);
    const closest = findClosestEntry(key, known);

    return `no entry has that name; entries: ${formatNames(
      map(known, ({ full }) => {
        return full;
      }),
    )}${formatSuggestion(closest)}`;
  }

  for (const names of matching) {
    const candidates = new Set(map(names, ({ full }) => full));

    if (candidates.size > 1) {
      return `several entries have that name; write one of: ${formatNames([...candidates])}`;
    }
  }
}
