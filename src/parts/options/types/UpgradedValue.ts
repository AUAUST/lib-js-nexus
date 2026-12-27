import type { Finding } from "#parts/options/types/Finding.ts";
import type { OptionPath } from "#parts/options/types/OptionPath.ts";

/**
 * What a source gives an option, brought to the current names and forms.
 */
export interface UpgradedValue {
  readonly value: unknown;
  readonly findings: readonly Finding[];
  /**
   * The options left as written, their upgrade having failed.
   */
  readonly refused: readonly OptionPath[];
}
