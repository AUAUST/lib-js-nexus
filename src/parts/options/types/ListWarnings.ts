import type { Resolution } from "#parts/options/types/Resolution.ts";

/**
 * Where a list option stands, and what receives its warnings.
 */
export type ListWarnings = Pick<
  Resolution<unknown>,
  "path" | "locate" | "report"
>;
