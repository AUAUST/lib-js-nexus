import type { Declaration } from "#parts/options/ports";
import type { LayerMerge } from "#parts/options/types";

/**
 * How the sources of the option `declaration` states combine, those of an
 * undeclared one included.
 */
export function getMerge(
  declaration: Pick<Declaration<unknown, unknown, never>, "merge"> | undefined,
): LayerMerge {
  return declaration?.merge ?? { kind: "replace" };
}
