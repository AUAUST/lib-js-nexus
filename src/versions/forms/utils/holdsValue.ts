import { entries, getOwn, isObject } from "@auaust/toolkit/object";

/**
 * Whether `output` is `input`, or an object holding each of its fields with the
 * same value at any depth.
 */
export function holdsValue(output: unknown, input: unknown): boolean {
  if (Object.is(output, input)) {
    return true;
  }

  return (
    isObject(output) &&
    isObject(input) &&
    entries(input).every(([key, value]) => {
      return holdsValue(getOwn(output, key), value);
    })
  );
}
