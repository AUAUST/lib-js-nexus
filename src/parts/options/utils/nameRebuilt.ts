import { isObject, isPlainObject } from "@auaust/toolkit";

import { getAtPath } from "#parts/options/utils/getAtPath.ts";
import { getPathKeys, type FormerForm, type Reading } from "#versions/forms";

function isUnlikeObject(value: unknown): boolean {
  return isObject(value) && !isPlainObject(value);
}

/**
 * `form` calling unknown each object that is not plain, that `current` refuses
 * and that it reads as a plain one, as what this one lacks cannot be told.
 */
export function nameRebuilt(
  form: FormerForm<unknown>,
  current: Reading<unknown>,
): FormerForm<unknown> {
  return {
    ...form,
    read(value) {
      const reading = form.read(value);

      if (reading.issues !== undefined) {
        return reading;
      }

      const rebuilt = (current.issues ?? [])
        .map(({ path = [] }) => getPathKeys(path))
        .filter((path) => {
          return (
            isUnlikeObject(getAtPath(value, path)) &&
            isPlainObject(getAtPath(reading.value, path))
          );
        });

      return { ...reading, unknown: [...(reading.unknown ?? []), ...rebuilt] };
    },
  };
}
