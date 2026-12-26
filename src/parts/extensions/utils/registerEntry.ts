import { freeze } from "@auaust/toolkit/object";

import type { EntryShape, RegisteredEntry } from "#parts/extensions/types";

/**
 * Joins an entry with its contributor and the former names it stated, if any.
 */
export function registerEntry<Extension>(
  entry: EntryShape,
  extension: Extension,
  formerNames: ReadonlyMap<EntryShape, readonly string[]>,
): RegisteredEntry<Extension, EntryShape> {
  const former = formerNames.get(entry);

  return freeze({
    entry,
    extension,
    ...(former === undefined ? {} : { formerNames: former }),
  });
}
