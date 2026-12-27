import type { GenericSchema } from "valibot";

import { declare } from "#parts/options/declarers/declare.ts";
import { listOptionSchema } from "#parts/options/schemas/listOptionSchema.ts";
import { resolveListOption } from "#parts/options/utils/resolveListOption.ts";
import type { Declaration, Default } from "#parts/options/ports";
import type {
  Description,
  ListOption,
  VersionedOption,
} from "#parts/options/types";

/**
 * Declares a list option: a missing input resolves to the `optional` default, an
 * item or array replaces it, and `prepend`, `append` and `exclude` adjust it.
 * Reports duplicated items and excluded items absent from the default.
 *
 * @stable
 */
export function declareList<Item extends string, Context = unknown>(
  item: GenericSchema<Item>,
  options: VersionedOption & {
    /**
     * Describes the option in its schema.
     */
    description?: Description;
    /**
     * The list a missing input resolves to, and adjustments apply to.
     */
    optional: Default<readonly Item[], Context>;
  },
): Declaration<
  ListOption<Item> | undefined,
  readonly Item[],
  NoInfer<Context>
> {
  return declare(listOptionSchema(item), {
    ...options,
    merge: { kind: "list" },
    adjust(input, fallback, resolution) {
      return resolveListOption(input, fallback, resolution);
    },
  });
}
