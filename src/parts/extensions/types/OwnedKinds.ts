import type { OwnedDeclaration } from "#parts/extensions/types/OwnedDeclaration.ts";

/**
 * Every declaration, by kind, then by key.
 */
export type OwnedKinds<Extension> = ReadonlyMap<
  string,
  ReadonlyMap<string, OwnedDeclaration<Extension, unknown>>
>;
