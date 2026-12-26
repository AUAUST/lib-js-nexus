import type { Package } from "#versions/contributions/types/Package.ts";
import type { Forms } from "#versions/forms";

/**
 * A place packages contribute entries to, each entry in one of its forms. It
 * accepts the versions from its oldest former form's to its own, one breaking
 * version per form.
 */
export interface Contract<Entry> extends Forms<Entry> {
  readonly place: string;
  readonly owner: Package;
  /**
   * The version of the current form, as `<breaking>.<additive>`.
   */
  readonly version: string;
}
