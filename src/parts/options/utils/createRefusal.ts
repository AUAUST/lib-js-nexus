import { OptionsError } from "#parts/options/errors/OptionsError.ts";
import { createFinding } from "#parts/options/utils/createFinding.ts";
import { renderOptionPath } from "#parts/options/utils/renderOptionPath.ts";
import type { Resolution } from "#parts/options/types";

/**
 * The error refusing an option as it resolves: one naming its source, caused by
 * `cause`, or `cause` itself when nothing tells sources apart.
 */
export function createRefusal(
  { path, locate }: Pick<Resolution<unknown>, "path" | "locate">,
  reason: string,
  cause: unknown,
): unknown {
  return locate === undefined
    ? cause
    : new OptionsError(
        renderOptionPath(path),
        [createFinding("invalid", locate(path), path, reason)],
        { cause },
      );
}
