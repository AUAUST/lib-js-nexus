import type { Package } from "#versions/contributions/types";

/**
 * A package as messages name it, with its version when stated.
 */
export function renderPackage({ name, version }: Package): string {
  return version === undefined ? name : `${name} ${version}`;
}
