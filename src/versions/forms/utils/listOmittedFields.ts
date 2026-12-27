import { isArray } from "@auaust/toolkit/array";
import { entries, isObject, isPlainObject, keys } from "@auaust/toolkit/object";

import { omitsItemParts } from "#versions/forms/utils/omitsItemParts.ts";
import { omitsMembers } from "#versions/forms/utils/omitsMembers.ts";
import type { FieldPath } from "#versions/forms/types";

/**
 * Lists the fields `input` holds and `output`, of its shape or rebuilt plain,
 * lacks at any depth, a list or object standing for those without a name.
 */
export function listOmittedFields(
  input: unknown,
  output: unknown,
  path: FieldPath = [],
): readonly FieldPath[] {
  if (input === output) {
    return [];
  }

  if (isArray(input) && isArray(output)) {
    if (input.length === output.length) {
      return input.flatMap((item: unknown, index) => {
        return listOmittedFields(item, output[index], [...path, index]);
      });
    }

    return output.length < input.length ||
      omitsItemParts(input, output, listOmittedFields)
      ? [path]
      : [];
  }

  if (isArray(input) || input instanceof Map || input instanceof Set) {
    return omitsMembers(input, output, listOmittedFields) ? [path] : [];
  }

  if (!isObject(input) || !isPlainObject(output)) {
    return [];
  }

  const kept: Readonly<Record<string, unknown>> = output;
  const held = entries(input);

  const isOpaque = (
    !isPlainObject(input) &&
    held.length === 0 &&
    !keys(kept).some((key) => key in input)
  );

  if (isOpaque) {
    return [path];
  }

  return held.flatMap(([key, value]) => {
    if (value === undefined) {
      return [];
    }

    return Object.hasOwn(kept, key)
      ? listOmittedFields(value, kept[key], [...path, key])
      : [[...path, key]];
  });
}
