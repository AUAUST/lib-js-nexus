import type { OptionOrigin } from "#parts/options/types/OptionOrigin.ts";

/**
 * One source's value of an option, `undefined` when it sets none, with its source.
 */
export interface SourcedValue {
  readonly value: unknown;
  readonly origin: OptionOrigin;
}
