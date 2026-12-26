import type { RegistryFinding } from "#parts/extensions/types/RegistryFinding.ts";
import type { RenamedFinding } from "#parts/extensions/types/RenamedFinding.ts";
import type { Finding as ContributionFinding } from "#versions/contributions";

/**
 * Something the user may have to act on in what a load collects, `kind` telling
 * what else it states.
 */
export type Finding = ContributionFinding | RegistryFinding | RenamedFinding;
