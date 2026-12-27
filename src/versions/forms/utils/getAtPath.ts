import { isArray, isPlainObject } from "@auaust/toolkit";
import { getOwn } from "@auaust/toolkit/object";

/**
 * What `value` holds at `path`, `undefined` when it leads nowhere.
 */
export function getAtPath(value: unknown, path: readonly string[]): unknown {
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
