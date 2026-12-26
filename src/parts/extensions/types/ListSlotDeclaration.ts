import type { StandardSchemaV1 } from "@standard-schema/spec";

import type { EdgeDeclaration } from "#parts/extensions/types/EdgeDeclaration.ts";
import type { PackageSource } from "#parts/extensions/types/PackageSource.ts";

export interface ListSlotDeclaration<Entry> {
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
  readonly entry?: StandardSchemaV1<unknown, Entry>;
}
