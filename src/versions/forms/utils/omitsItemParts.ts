import { isObject } from "@auaust/toolkit/object";

/**
 * Whether an object `input` holds has, in its order, no counterpart in `output`,
 * a list given more items, that by `listOmitted` keeps all its parts.
 */
export function omitsItemParts(
  input: readonly unknown[],
  output: readonly unknown[],
  listOmitted: (input: unknown, output: unknown) => readonly unknown[],
): boolean {
  let left = output.filter(isObject);

  if (left.length === 0) {
    return false;
  }

  // @debt an added item holding all that a kept one loses passes for it, hiding the loss
  for (const item of input.filter(isObject)) {
    const counterpart = left.findIndex((other) => {
      return listOmitted(item, other).length === 0;
    });

    if (counterpart === -1) {
      return true;
    }

    left = left.slice(counterpart + 1);
  }

  return false;
}
