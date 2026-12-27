import { isObject } from "@auaust/toolkit/object";

import type { FieldPath } from "#versions/forms/types";

/**
 * The keys of `path` as text, list positions included.
 */
export function getPathKeys(path: FieldPath): readonly string[] {
  return path.map((segment) => {
    return String(isObject(segment) ? segment.key : segment);
  });
}
