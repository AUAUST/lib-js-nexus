import type { VersionedContribution } from "#versions/contributions/types/VersionedContribution.ts";

/**
 * What a package contributes to a place: plain data, a bare list standing for
 * the place's first version.
 */
export type Contribution<Entry> =
  | readonly Entry[]
  | VersionedContribution<Entry>;
