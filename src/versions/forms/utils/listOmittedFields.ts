import { isArray } from "@auaust/toolkit/array";
import { entries, isObject, isPlainObject, keys } from "@auaust/toolkit/object";

import { omitsMembers } from "#versions/forms/utils/omitsMembers.ts";
import type { FieldPath } from "#versions/forms/types";

/**
 * Lists the fields `input` holds and `output`, of its shape or rebuilt plain,
 * lacks at any depth, an object standing for those without a name.
 */
export function listOmittedFields(
  input: unknown,
  output: unknown,
  path: FieldPath = [],
): readonly FieldPath[] {
  if (input === output) {
    return [];
  }

  // @debt a schema dropping items of a list goes unreported, their fields having no counterpart to compare
  if (isArray(input) && isArray(output)) {
    return input.length === output.length
      ? input.flatMap((item: unknown, index) => {
          return listOmittedFields(item, output[index], [...path, index]);
        })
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
