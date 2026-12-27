import { lazy, type GenericSchema } from "valibot";

import { freeze } from "@auaust/toolkit/object";

import type { Declaration } from "#parts/options/ports";
import type {
  LayerMerge,
  ReferenceDeclaration,
  Resolution,
  VersionedOption,
} from "#parts/options/types";

/**
 * Declares an option as the one `target` returns, read on first use, so a
 * declaration can hold itself. The names the option had are its own, never those
 * of the one it refers to.
 *
 * @stable
 */
export function declareReference<
  Input,
  Output,
  Context,
  Target extends Declaration<Input, Output, Context> = Declaration<
    Input,
    Output,
    Context
  >,
>(
  target: () => Declaration<Input, Output, Context> & Target,
  options: Pick<VersionedOption, "formerNames"> = {},
): ReferenceDeclaration<Target, Input, Output, Context> {
  function resolve(input: unknown, resolution: Resolution<Context>): Output {
    return target().resolve(input, resolution);
  }

  const merge: LayerMerge = {
    kind: "reference",
    target,
  };

  return freeze({
    target,
    schema: lazy((): GenericSchema<Input> => target().schema),
    merge,
    formerNames: options.formerNames,
    resolve,
  });
}
