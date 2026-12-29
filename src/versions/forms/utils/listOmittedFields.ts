import { isArray } from "@auaust/toolkit/array";
import { entries, isObject, isPlainObject } from "@auaust/toolkit/object";

import { isOpaque } from "#versions/forms/utils/isOpaque.ts";
import { omitsItemParts } from "#versions/forms/utils/omitsItemParts.ts";
import { omitsMembers } from "#versions/forms/utils/omitsMembers.ts";
import type { FieldPath } from "#versions/forms/types";

function listOmittedItems(
  input: readonly unknown[],
  output: readonly unknown[],
  path: FieldPath,
): readonly FieldPath[] {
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
    return listOmittedItems(input, output, path);
  }

  if (isArray(input)) {
    return isPlainObject(output) &&
      listOmittedFields({ ...input }, output).length > 0
      ? [path]
      : [];
  }

  if (input instanceof Map || input instanceof Set) {
    return omitsMembers(input, output, listOmittedFields) ? [path] : [];
  }

  if (!isObject(input) || !isPlainObject(output)) {
    return [];
  }

  if (isOpaque(input, output)) {
    return [path];
  }

  const kept: Readonly<Record<string, unknown>> = output;

  const stated = entries(input).filter(([, value]) => value !== undefined);

  return stated.flatMap(([key, value]) => {
    return Object.hasOwn(kept, key)
      ? listOmittedFields(value, kept[key], [...path, key])
      : [[...path, key]];
  });
}
