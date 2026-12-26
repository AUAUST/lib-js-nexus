import { map } from "@auaust/toolkit/array";

import type { EntryName, EntryNames } from "#parts/extensions/names/types";
import type { EntryShape } from "#parts/extensions/types";

/**
 * The names of an entry of a slot scoping them by the field `nameScope`, if it
 * does; a former name holding a `/` there states the scope it was in.
 */
export function readEntryNames(
  {
    entry,
    formerNames = [],
  }: {
    readonly entry: EntryShape;
    readonly formerNames?: readonly string[];
  },
  nameScope: string | undefined,
): EntryNames | undefined {
  const { name } = entry;

  if (name == null) {
    return;
  }

  if (nameScope === undefined) {
    return {
      name,
      full: name,
      former: map(formerNames, (former) => {
        return { name: former, full: former };
      }),
    };
  }

  const scope = String(Reflect.get(entry, nameScope));

  return {
    name,
    full: `${scope}/${name}`,
    former: map(formerNames, (former): EntryName => {
      return former.includes("/")
        ? { name: former.slice(former.indexOf("/") + 1), full: former }
        : { name: former, full: `${scope}/${former}` };
    }),
  };
}
