import type { Finding } from "#versions/contributions/types/Finding.ts";

/**
 * What a place gets from a contribution: the entries read, in the current form
 * and their order, and each finding once.
 */
export interface ContributionReading<Entry> {
  readonly entries: readonly Entry[];
  readonly findings: readonly Finding[];
}
