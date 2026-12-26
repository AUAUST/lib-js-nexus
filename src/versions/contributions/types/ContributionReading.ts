import type { Finding } from "#versions/contributions/types/Finding.ts";

/**
 * What a place gets from a contribution: the entries read, in the current form
 * and their order, and each finding once.
 */
export interface ContributionReading<Entry> {
  readonly entries: readonly Entry[];
  /**
   * The position each of `entries` has in the contribution, others being refused.
   */
  readonly positions: readonly number[];
  readonly findings: readonly Finding[];
}
