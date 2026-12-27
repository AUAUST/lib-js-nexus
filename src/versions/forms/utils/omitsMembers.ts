import { isPropertyKey } from "@auaust/toolkit";
import { isArray } from "@auaust/toolkit/array";
import { isPlainObject } from "@auaust/toolkit/object";

import { holdsValue } from "#versions/forms/utils/holdsValue.ts";

type Collection =
  | readonly unknown[]
  | ReadonlyMap<unknown, unknown>
  | ReadonlySet<unknown>;

/**
 * Whether `output`, a collection of the same kind or a plain object, lacks a
 * member of `input`, a default in its place included, or, by `listOmitted`,
 * a part of one.
 */
export function omitsMembers(
  input: Collection,
  output: unknown,
  listOmitted: (input: unknown, output: unknown) => readonly unknown[],
): boolean {
  if (
    (input instanceof Map && output instanceof Map) ||
    (input instanceof Set && output instanceof Set)
  ) {
    return listOmitted([...input], [...output]).length > 0;
  }

  if (isArray(output) || !isPlainObject(output)) {
    return false;
  }

  const kept: Readonly<Record<PropertyKey, unknown>> = output;

  return Array.from<readonly [unknown, unknown]>(input.entries()).some(
    ([key, member]) => {
      return (
        member !== undefined &&
        (!isPropertyKey(key) ||
          !Object.hasOwn(kept, key) ||
          (!isArray(input) && !holdsValue(kept[key], member)) ||
          listOmitted(member, kept[key]).length > 0)
      );
    },
  );
}
