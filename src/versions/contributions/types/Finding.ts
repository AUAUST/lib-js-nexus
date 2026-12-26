import type { findingSeverities } from "#versions/contributions/constants";
import type { FindingKind } from "#versions/contributions/types/FindingKind.ts";
import type { Package } from "#versions/contributions/types/Package.ts";

/**
 * Something the user may have to act on in what a package contributes.
 */
export interface Finding {
  /**
   * Identifies the finding from one load to the next, whatever the versions.
   */
  readonly key: string;
  readonly kind: FindingKind;
  readonly severity: (typeof findingSeverities)[FindingKind];
  readonly place: string;
  readonly contributor: Package;
  readonly owner: Package;
  /**
   * The version the contribution states, as written.
   */
  readonly written: string;
  /**
   * The version its reader knows.
   */
  readonly known: string;
  /**
   * The name of the package to update.
   */
  readonly update: string;
  readonly reason: string;
  /**
   * The whole finding in one sentence, for a host printing it as is.
   */
  readonly message: string;
}
