import type { VersionedDeclaration } from "#parts/extensions/types/VersionedDeclaration.ts";
import type { FormSource } from "#versions/forms";

export interface BucketSlotDeclaration<Entry> extends VersionedDeclaration {
  readonly kind: "bucket";
  /**
   * The entries' current form.
   */
  readonly entry?: FormSource<Entry>;
}
