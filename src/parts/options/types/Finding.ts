import type { OptionPath } from "#parts/options/types/OptionPath.ts";
import type { SharedFinding } from "#versions/contributions";

/**
 * Something the user may have to act on in what a source gives an option.
 */
export interface Finding extends SharedFinding {
  /**
   * `invalid` covers a missing value, `overridden` an invalid one a higher source
   * hides, the others items of a list.
   */
  readonly kind: "invalid" | "overridden" | "duplicated" | "unmatched";
  readonly severity: "refusal" | "warning";
  readonly option: OptionPath;
}
