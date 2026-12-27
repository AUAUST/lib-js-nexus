import { isObject } from "@auaust/toolkit/object";

import { holdsValue } from "#versions/forms/utils/holdsValue.ts";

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

  let left = kept;

  // @debt an item left out whole while others are added goes unnamed when what stays holds its fields or it is no object
  for (const item of input.filter(isObject)) {
    if (kept.every((other) => listOmitted(item, other).length === 0)) {
      continue;
    }

    const counterpart = left.findIndex((other) => holdsValue(other, item));

    if (counterpart === -1) {
      return true;
    }

    left = left.toSpliced(counterpart, 1);
  }

  return false;
}
