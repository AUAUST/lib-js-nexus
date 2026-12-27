import { isObject } from "@auaust/toolkit/object";

import { holdsValue } from "#versions/forms/utils/holdsValue.ts";
import { matchesEach } from "#versions/forms/utils/matchesEach.ts";

/**
 * Whether an object `input` holds may have lost a part in `output`, a list
 * given more items: none there holds its values, and one, by `listOmitted`,
 * lacks a part.
 */
export function omitsItemParts(
  input: readonly unknown[],
  output: readonly unknown[],
  listOmitted: (input: unknown, output: unknown) => readonly unknown[],
): boolean {
  const kept = output.filter(isObject);

  // @debt an item left out whole while others are added goes unnamed when what stays holds its fields or it is no object
  const incomplete = input.filter(isObject).filter((item) => {
    return kept.some((other) => listOmitted(item, other).length > 0);
  });

  return !matchesEach(incomplete, kept, (item, other) => {
    return holdsValue(other, item);
  });
}
