import { isPlainObject } from "@auaust/toolkit";
import { getOwn } from "@auaust/toolkit/object";

import { getMemberMerge } from "#parts/options/utils/getMemberMerge.ts";
import { getMerge } from "#parts/options/utils/getMerge.ts";
import type { LayerMerge, OptionPath, Standing } from "#parts/options/types";

function getMember(value: unknown, key: string): unknown {
  return isPlainObject(value) ? getOwn(value, key) : undefined;
}

/**
 * What becomes of what `value` gives at `path`, under the values of the
 * sources above it.
 */
export function judgeStanding(
  merge: LayerMerge,
  higher: readonly unknown[],
  value: unknown,
  path: OptionPath,
): Standing {
  if (merge.kind === "reference") {
    return judgeStanding(getMerge(merge.target()), higher, value, path);
  }

  if (value === undefined) {
    return "absent";
  }

  const above = higher.filter((other) => other !== undefined);

  if (merge.kind === "list") {
    const isHidden = above.some((other) => {
      return other !== true && !isPlainObject(other);
    });

    return isHidden ? "hidden" : "combined";
  }

  if (
    merge.kind === "replace" ||
    !isPlainObject(value) ||
    !above.every((other) => isPlainObject(other))
  ) {
    return above.length === 0 ? "whole" : "hidden";
  }

  const [key, ...rest] = path;

  if (key === undefined) {
    return "combined";
  }

  const standing = judgeStanding(
    getMemberMerge(merge, key),
    above.map((other) => getMember(other, key)),
    getMember(value, key),
    rest,
  );

  // @debt a value a tree hides may be refused only for lacking what a higher source gives beside it, and is then reported for nothing
  return merge.kind === "tree" && standing === "whole" ? "combined" : standing;
}
