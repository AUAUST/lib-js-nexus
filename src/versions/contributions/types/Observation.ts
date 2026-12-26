import type { FindingKind } from "#versions/contributions/types/FindingKind.ts";

/**
 * A finding before the packages it concerns are named.
 */
export interface Observation {
  readonly kind: FindingKind;
  /**
   * What tells it from the contribution's other findings of its kind.
   */
  readonly subject?: string | undefined;
  readonly reason: string;
  readonly update: "contributor" | "owner";
}
