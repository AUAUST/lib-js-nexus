import type { EdgeDeclaration } from "#parts/extensions/types/EdgeDeclaration.ts";
import type { PackageSource } from "#parts/extensions/types/PackageSource.ts";
import type { VersionedDeclaration } from "#parts/extensions/types/VersionedDeclaration.ts";
import type { FormSource } from "#versions/forms";

export interface ListSlotDeclaration<Entry> extends VersionedDeclaration {
  readonly kind?: "list";
  readonly stages?: readonly string[];
  readonly edges?: boolean | EdgeDeclaration;
  /**
   * Entry field within each value of which entry names are unique; unique across
   * the slot without it.
   */
  readonly nameScope?: string;
  /**
   * Whether a project chooses by names only a loaded entry reveals, which the
   * slot's reader passes to `chooseNames`.
   *
   * @experimental
   */
  readonly loadedNames?: boolean;
  /**
   * Opens the slot to listed packages, stating where each states its entries;
   * only extensions contribute without it.
   */
  readonly packages?: PackageSource;
  /**
   * The entries' current form. {@link FormSource} tells which losses go unnamed.
   */
  readonly entry?: FormSource<Entry>;
}
