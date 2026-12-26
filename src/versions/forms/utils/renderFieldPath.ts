import { isNumber } from "@auaust/toolkit/number";
import { isObject } from "@auaust/toolkit/object";

import type { FieldPath } from "#versions/forms/types";

/**
 * Names a field by the names leading to it, leaving out list positions, so one
 * field has one name in every item.
 */
export function renderFieldPath(path: FieldPath): string {
  return path
    .map((segment) => {
      return isObject(segment) ? segment.key : segment;
    })
    .filter((key) => !isNumber(key))
    .map(String)
    .join(".");
}
