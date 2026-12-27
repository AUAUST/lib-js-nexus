import type { Declaration } from "#parts/options/ports";
import type { DeclarationEntries } from "#parts/options/types/DeclarationEntries.ts";

/**
 * An object option's declaration, exposing its entries' declarations.
 */
export interface ObjectDeclaration<
  Entries extends DeclarationEntries,
  Input,
  Output,
  Context,
> extends Declaration<Input, Output, Context> {
  readonly entries: Entries;
}
