import { isArray } from "@auaust/toolkit/array";
import { entries, isPlainObject } from "@auaust/toolkit/object";

import type { FieldPath } from "#versions/forms/types";

/**
 * Lists the fields `input` holds and `output` lacks, at any depth both
 * keep their shape to.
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

  if (!isPlainObject(input) || !isPlainObject(output)) {
    return [];
  }

  const kept: Readonly<Record<string, unknown>> = output;

  return entries(input).flatMap(([key, value]) => {
    if (value === undefined) {
      return [];
    }

    return Object.hasOwn(kept, key)
      ? listOmittedFields(value, kept[key], [...path, key])
      : [[...path, key]];
  });
}
