import type { Resolution } from "#parts/options/types";

/**
 * Names the source of an option, standing in for the one a caller resolving a
 * declaration without a reading leaves out.
 */
export function locateOption(
  { locate }: Pick<Resolution<unknown>, "locate">,
  path: readonly string[],
): string {
  return locate?.(path) ?? "an unnamed source";
}
