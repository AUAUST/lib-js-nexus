import { flatMap } from "@auaust/toolkit/array";

import { findNamedEntries, type EntryNames } from "#parts/extensions/names";

/**
 * What a choice covering the entries `covered` may call one of them, the most
 * precise first; a former name another now holds is no longer its own.
 */
export function listEntryKeys(
  names: EntryNames | undefined,
  covered: readonly EntryNames[] = [],
): readonly string[] {
  if (names === undefined) {
    return [];
  }

  const former = flatMap(names.former, ({ full, name }) => [full, name]);

  return [
    names.full,
    names.name,
    ...former.filter((key) => findNamedEntries(covered, key).includes(names)),
  ];
}
