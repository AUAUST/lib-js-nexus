import type { Finding } from "#parts/options/types/Finding.ts";
import type { OptionPath } from "#parts/options/types/OptionPath.ts";

/**
 * What an option resolves with besides its input, as plain data and functions
 * any installed copy can read.
 */
export interface Resolution<Context> {
  /**
   * What defaults are computed from.
   */
  readonly context: Context;
  /**
   * Where the option stands, for messages.
   */
  readonly path: OptionPath;
  /**
   * The objects only default sources set, their own default lying under them.
   *
   * @default none
   */
  readonly unstated?: readonly OptionPath[] | undefined;
  /**
   * Names the source setting the option at a path.
   */
  locate?(path: OptionPath): string;
  /**
   * Receives what does not fail the resolution.
   */
  report?(finding: Finding): void;
}
