import type { RegistryFinding } from "#parts/extensions/types/RegistryFinding.ts";
import type { Finding as ContributionFinding } from "#versions/contributions";
import type { RenamedFinding } from "#versions/names";

/**
 * Something the user may have to act on in what a load collects, `kind` telling
 * what else it states.
 */
export type Finding = ContributionFinding | RegistryFinding | RenamedFinding;
