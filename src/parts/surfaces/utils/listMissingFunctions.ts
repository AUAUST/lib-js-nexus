import { isFunction } from "@auaust/toolkit/function";
import { get } from "@auaust/toolkit/object";

/**
 * Those of `names` under which `module` exports no function.
 */
export function listMissingFunctions<Name extends PropertyKey>(
  module: unknown,
  names: readonly Name[],
): readonly Name[] {
  return names.filter((name) => !isFunction(get(module, name)));
}
