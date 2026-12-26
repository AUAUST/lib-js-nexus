import type { Observation } from "#versions/contributions/types/Observation.ts";
import type { Version } from "#versions/contributions/types/Version.ts";

/**
 * What a contribution's wrapper states, before any entry is read.
 */
export interface OpenedContribution {
  /**
   * The version stated, as written.
   */
  readonly written: string;
  /**
   * `undefined` when the wrapper is refused, `observations` stating why.
   */
  readonly content:
    | {
        readonly version: Version;
        readonly essential: readonly string[];
        readonly entries: readonly unknown[];
      }
    | undefined;
  readonly observations: readonly Observation[];
}
