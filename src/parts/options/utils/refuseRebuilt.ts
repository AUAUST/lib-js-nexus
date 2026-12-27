import { isObject, isPlainObject } from "@auaust/toolkit";

import { getAtPath } from "#parts/options/utils/getAtPath.ts";
import { getPathKeys, type FormerForm, type Reading } from "#versions/forms";

function isUnlikeObject(value: unknown): boolean {
  return isObject(value) && !isPlainObject(value);
}

/**
 * `form` refusing each object that is not plain, that `current` refuses and that
 * it reads as a plain one, even whole: sources could not combine it.
 */
export function refuseRebuilt(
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

      const issues = (current.issues ?? []).filter(({ path = [] }) => {
        const keys = getPathKeys(path);

        return (
          isUnlikeObject(getAtPath(value, keys)) &&
          isPlainObject(getAtPath(reading.value, keys))
        );
      });

      return issues.length === 0
        ? reading
        : { issues, unknown: reading.unknown };
    },
  };
}
