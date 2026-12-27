import type { OptionPath } from "#parts/options/types/OptionPath.ts";

/**
 * Why a schema refuses the value at `path`.
 */
export interface OptionIssue {
  readonly path: OptionPath;
  readonly message: string;
}
