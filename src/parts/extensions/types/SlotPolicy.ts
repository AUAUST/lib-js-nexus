import type { SlotDeclaration } from "#parts/extensions/types/SlotDeclaration.ts";

/**
 * How a slot reads its entries: ordered, picked by name, or called.
 */
export type SlotPolicy = NonNullable<SlotDeclaration["kind"]>;
