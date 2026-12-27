import { isPropertyKey } from "@auaust/toolkit";
import { isArray } from "@auaust/toolkit/array";
import {
  entries,
  getOwn,
  isObject,
  isPlainObject,
} from "@auaust/toolkit/object";

import { isOpaque } from "#versions/forms/utils/isOpaque.ts";

type Collection = ReadonlyMap<unknown, unknown> | ReadonlySet<unknown>;

function holdsMembers(output: object, input: Collection): boolean {
  if (isPlainObject(output)) {
    return Array.from<readonly [unknown, unknown]>(input.entries()).every(
      ([key, member]) => {
        return (
          member === undefined ||
          (isPropertyKey(key) && holdsValue(getOwn(output, key), member))
        );
      },
    );
  }

  if (!isArray(output) && !(output instanceof Map || output instanceof Set)) {
    return false;
  }

  const kept: readonly unknown[] = [...output];

  return (
    kept.length === input.size &&
    [...input].every((member) => kept.some((item) => holdsValue(item, member)))
  );
}

/**
 * Whether `output` is `input`, equals it, or holds each of its fields or members
 * with the same value at any depth; never when `input` hides what it holds.
 */
export function holdsValue(output: unknown, input: unknown): boolean {
  if (Object.is(output, input)) {
    return true;
  }

  if (!isObject(output) || !isObject(input)) {
    return false;
  }

  if (input instanceof Map || input instanceof Set) {
    return holdsMembers(output, input);
  }

  if (input instanceof Date) {
    return (
      output instanceof Date && Object.is(output.getTime(), input.getTime())
    );
  }

  if (
    isOpaque(input, output) ||
    (isArray(input) && isArray(output) && input.length !== output.length)
  ) {
    return false;
  }

  return entries(input).every(([key, value]) => {
    return holdsValue(getOwn(output, key), value);
  });
}
