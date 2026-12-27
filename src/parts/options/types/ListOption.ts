import type { MaybeArray } from "@auaust/toolkit/types";

import type { ListAdjustment } from "#parts/options/types/ListAdjustment.ts";

/**
 * A list option's input: items replacing its default list, or an adjustment of it.
 */
export type ListOption<Item> = MaybeArray<Item> | ListAdjustment<Item>;
