import type { EntryShape } from "#parts/extensions/types/EntryShape.ts";
import type { RegisteredEntry } from "#parts/extensions/types/RegisteredEntry.ts";

/**
 * An entry on its way into its slot, with the label errors name it by.
 */
export interface LabelledEntry<Extension> {
  readonly contribution: RegisteredEntry<Extension, EntryShape>;
  readonly label: string;
}
