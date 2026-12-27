import { lazy, type GenericSchema } from "valibot";

import { freeze } from "@auaust/toolkit/object";

import type { Declaration } from "#parts/options/ports";
import type { LayerMerge, Resolution } from "#parts/options/types";

/**
 * Declares an option as the one `target` returns, read on first use, so a
 * declaration can hold itself.
 *
 * @stable
 */
export function declareReference<Input, Output, Context>(
  target: () => Declaration<Input, Output, Context>,
): Declaration<Input, Output, Context> {
  function resolve(input: unknown, resolution: Resolution<Context>): Output {
    return target().resolve(input, resolution);
  }

  const merge: LayerMerge = {
    kind: "reference",
    target: () => {
      return target().merge ?? { kind: "replace" };
    },
  };

  return freeze({
    schema: lazy((): GenericSchema<Input> => target().schema),
    merge,
    resolve,
  });
}
