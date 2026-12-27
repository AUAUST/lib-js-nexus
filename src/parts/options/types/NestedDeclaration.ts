import type { Declaration } from "#parts/options/ports";
import type { DeclarationEntries } from "#parts/options/types/DeclarationEntries.ts";
import type { ObjectDeclaration } from "#parts/options/types/ObjectDeclaration.ts";
import type { RecordDeclaration } from "#parts/options/types/RecordDeclaration.ts";
import type { ReferenceDeclaration } from "#parts/options/types/ReferenceDeclaration.ts";

type AnyDeclaration = Declaration<unknown, unknown, never>;

/**
 * A declaration telling those of the options it holds, or the one it refers to.
 */
export type NestedDeclaration =
  | ObjectDeclaration<DeclarationEntries, unknown, unknown, never>
  | RecordDeclaration<AnyDeclaration, unknown, unknown, never>
  | ReferenceDeclaration<AnyDeclaration, unknown, unknown, never>;
