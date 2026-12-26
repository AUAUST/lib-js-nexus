import type { PackageName } from "#parts/extensions/types";

/**
 * Whether `text` is an npm package name, scoped or not, without a subpath.
 */
export function isPackageName(text: string): text is PackageName {
  return /^(?:@[\w.~-]+\/)?[\w~-][\w.~-]*$/u.test(text);
}
