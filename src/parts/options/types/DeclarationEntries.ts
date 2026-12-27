import type { Declaration } from "#parts/options/ports";

/**
 * The declarations of an object option's entries, by key.
 */
export type DeclarationEntries = Readonly<
  Record<string, Declaration<unknown, unknown, never>>
>;
