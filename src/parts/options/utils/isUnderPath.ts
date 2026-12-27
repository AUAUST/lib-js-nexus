import type { OptionPath } from "#parts/options/types";

/**
 * Whether `path` leads to the option at `ancestor`, or to one it holds.
 */
export function isUnderPath(path: OptionPath, ancestor: OptionPath): boolean {
  return ancestor.every((key, index) => path[index] === key);
}
