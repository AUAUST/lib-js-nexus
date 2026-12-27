import { isArray, isPlainObject } from "@auaust/toolkit";
import { getOwn } from "@auaust/toolkit/object";

import type { OptionPath } from "#parts/options/types";

/**
 * What `value` holds at `path`, `undefined` when it leads nowhere.
 */
export function getAtPath(value: unknown, path: OptionPath): unknown {
  let held = value;

  for (const key of path) {
    held = isArray(held)
      ? held[Number(key)]
      : isPlainObject(held)
        ? getOwn(held, key)
        : undefined;
  }

  return held;
}
