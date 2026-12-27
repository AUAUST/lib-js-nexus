import { isArray } from "@auaust/toolkit/array";
import { isObject, isPlainObject, keys } from "@auaust/toolkit/object";

/**
 * Whether `input` is an instance showing no field, of which `output` reads
 * nothing, so what it holds cannot be told.
 */
export function isOpaque(input: object, output: unknown): boolean {
  return (
    !isArray(input) &&
    !isPlainObject(input) &&
    keys(input).length === 0 &&
    !(isObject(output) && keys(output).some((key) => key in input))
  );
}
