import type { DeclarationEntries } from "#parts/options/types/DeclarationEntries.ts";
import type { OutputOf } from "#parts/options/types/OutputOf.ts";

/**
 * An object option's value: each entry's value under its key.
 */
export type ObjectOutput<Entries extends DeclarationEntries> = {
  readonly [Key in keyof Entries]: OutputOf<Entries[Key]>;
};
