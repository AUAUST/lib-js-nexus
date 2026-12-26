import type { StatedChoice } from "#parts/extensions/types";

/**
 * A choice whose slots go by their current names.
 */
export interface ResolvedChoice extends StatedChoice {
  /**
   * The former name each renamed slot is written by, by current name.
   */
  readonly writtenSlots: ReadonlyMap<string, string>;
}
