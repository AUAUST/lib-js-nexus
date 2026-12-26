import type { findingSeverities } from "#versions/contributions/constants";

/**
 * What a finding is about, its severity following from it.
 */
export type FindingKind = keyof typeof findingSeverities;
