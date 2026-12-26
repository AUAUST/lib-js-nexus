/**
 * Where a field stands in a value, outermost first, each segment stated as
 * Standard Schema states it.
 */
export type FieldPath = readonly (
  PropertyKey | { readonly key: PropertyKey }
)[];
