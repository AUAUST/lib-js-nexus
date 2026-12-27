import { isArray, isFunction, isPlainObject } from "@auaust/toolkit";
import { entries } from "@auaust/toolkit/object";

/**
 * The expression giving `value` in the page, a function by its source.
 */
export function renderValue(value: unknown): string {
  if (isFunction(value)) {
    return `(${String(value)})`;
  }

  if (isArray(value)) {
    return `[${value.map(renderValue).join(", ")}]`;
  }

  if (isPlainObject(value)) {
    const fields = entries(value).map(([key, field]) => {
      return `${JSON.stringify(key)}: ${renderValue(field)}`;
    });

    return `{ ${fields.join(", ")} }`;
  }

  return value === undefined ? "undefined" : JSON.stringify(value);
}
