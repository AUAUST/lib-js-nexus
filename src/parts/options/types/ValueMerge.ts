/**
 * How the sources of an option holding one value combine: `replace` takes the
 * highest, `list` composes adjustments, `tree` merges plain objects at any depth.
 */
export interface ValueMerge {
  readonly kind: "replace" | "list" | "tree";
}
