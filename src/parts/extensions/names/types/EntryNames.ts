import type { EntryName } from "#parts/extensions/names/types/EntryName.ts";

/**
 * The name of an entry, with those it had.
 */
export interface EntryNames extends EntryName {
  readonly former: readonly EntryName[];
}
