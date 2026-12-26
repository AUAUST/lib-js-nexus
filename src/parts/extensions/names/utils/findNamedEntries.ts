import type { EntryNames } from "#parts/extensions/names/types";

/**
 * Those of `entries` that `name` may refer to: the one holding it as its full
 * name, otherwise each going by it without its scope or having gone by it.
 */
export function findNamedEntries<Names extends EntryNames>(
  entries: readonly Names[],
  name: string,
): readonly Names[] {
  const exact = entries.filter(({ full }) => full === name);

  return exact.length > 0
    ? exact
    : entries.filter((entry) => {
        return [entry, ...entry.former].some((held) => {
          return held.name === name || held.full === name;
        });
      });
}
