import { isArray, isPlainObject } from "@auaust/toolkit";
import { entries, fromEntries } from "@auaust/toolkit/object";

import type { OptionPath } from "#parts/options/types";

/**
 * A copy of `value` without what it holds at `path`; `value` itself when it
 * holds nothing there.
 */
export function omitAtPath(value: unknown, path: OptionPath): unknown {
  const [head, ...rest] = path;

  if (head === undefined) {
    return value;
  }

  if (isArray(value)) {
    return value.map((item: unknown, index) => {
      return String(index) === head ? omitAtPath(item, rest) : item;
    });
  }

  if (!isPlainObject(value)) {
    return value;
  }

  return fromEntries(
    entries(value).flatMap(([key, member]) => {
      if (key !== head) {
        return [[key, member] as const];
      }

      return rest.length === 0
        ? []
        : [[key, omitAtPath(member, rest)] as const];
    }),
  );
}
