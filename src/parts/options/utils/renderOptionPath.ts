import type { OptionPath } from "#parts/options/types";

/**
 * `path` as messages name it, its keys joined by dots; `options` for all of them.
 *
 * @stable
 */
export function renderOptionPath(path: OptionPath): string {
  return path.length === 0 ? "options" : path.join(".");
}
