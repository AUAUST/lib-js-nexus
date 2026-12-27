import type { Finding } from "#parts/options/types/Finding.ts";
import type { OptionPath } from "#parts/options/types/OptionPath.ts";
import type { OptionSource } from "#parts/options/types/OptionSource.ts";
import type { Package } from "#versions/contributions";

/**
 * What an option is read from, and what receives its warnings.
 */
export interface ReadingOptions {
  /**
   * The tool whose options they are, as errors name it.
   */
  readonly owner: Package;
  /**
   * Where the option stands among the tool's, for messages.
   *
   * @default []
   */
  readonly path?: OptionPath;
  /**
   * What gives the option a value, highest precedence first.
   */
  readonly sources: readonly OptionSource[];
  /**
   * Receives each warning and notice once, those met at resolving included.
   */
  report(this: void, finding: Finding): void;
}
