import type { RenamedOptionFinding } from "#parts/options/types/RenamedOptionFinding.ts";
import type { ValueFinding } from "#parts/options/types/ValueFinding.ts";

/**
 * Something the user may have to act on in what a source gives an option.
 */
export type Finding = ValueFinding | RenamedOptionFinding;
