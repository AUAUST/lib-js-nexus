import type { OptionPath } from "#parts/options/types/OptionPath.ts";
import type { SharedFinding } from "#versions/contributions";

/**
 * Something the user may have to act on in the value a source gives an option.
 */
export interface ValueFinding extends SharedFinding {
  /**
   * `overridden` covers a refused value a higher source hides, `unknown` and
   * `lost` the fields an upgrade drops.
   */
  readonly kind:
    | "invalid"
    | "overridden"
    | "duplicated"
    | "unmatched"
    | "upgraded"
    | "stopped"
    | "misupgraded"
    | "unknown"
    | "lost";
  readonly option: OptionPath;
}
