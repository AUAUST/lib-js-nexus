import { isPlainObject } from "@auaust/toolkit/object";

import { holdsValue } from "#versions/forms/utils/holdsValue.ts";

/**
 * Whether `output` lacks a member of `input`, or, of the same kind, by
 * `listOmitted`, a part of one; a plain object holding another value under a
 * member's key lacks it.
 */
export function omitsMembers(
  input: ReadonlyMap<unknown, unknown> | ReadonlySet<unknown>,
  output: unknown,
  listOmitted: (input: unknown, output: unknown) => readonly unknown[],
): boolean {
  if (
    (input instanceof Map && output instanceof Map) ||
    (input instanceof Set && output instanceof Set)
  ) {
    return listOmitted([...input], [...output]).length > 0;
  }

  return isPlainObject(output) && !holdsValue(output, input);
}
