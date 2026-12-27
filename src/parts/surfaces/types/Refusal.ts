import type { RefusalKind } from "#parts/surfaces/types/RefusalKind.ts";
import type { Package } from "#versions/contributions";

/**
 * Why a package cannot give what was asked of one of its entries.
 */
export interface Refusal {
  readonly kind: RefusalKind;
  readonly entry: string;
  /**
   * The package asked, without a version when it is not installed.
   */
  readonly package: Package;
  /**
   * Where the project finds the package, left out when it is not installed.
   */
  readonly directory?: string;
  /**
   * The whole refusal with what to do about it, for a caller printing it as is.
   */
  readonly message: string;
}
