import type { EntryShape, ExtensionShape } from "#parts/extensions/types";

/**
 * The entries an extension contributes, by slot.
 */
export function readContributed({
  contributes = {},
}: ExtensionShape): Readonly<Record<string, readonly EntryShape[]>> {
  // @debt `ExtensionShape` types `contributes` as `object`, so its entries are read through a cast
  return contributes as Readonly<Record<string, readonly EntryShape[]>>;
}
