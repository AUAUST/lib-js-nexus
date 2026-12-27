import { isPlainObject } from "@auaust/toolkit";
import { entries, getOwn } from "@auaust/toolkit/object";

import { getMemberMerge } from "#parts/options/utils/getMemberMerge.ts";
import { getMerge } from "#parts/options/utils/getMerge.ts";
import type { LayerMerge, OptionPath } from "#parts/options/types";

/**
 * The objects of `value` that have a declared default and that none of
 * `statements` sets.
 */
export function listUnstated(
  merge: LayerMerge,
  value: unknown,
  statements: readonly unknown[],
  path: OptionPath,
): readonly OptionPath[] {
  if (merge.kind === "reference") {
    return listUnstated(getMerge(merge.target()), value, statements, path);
  }

  if (
    !isPlainObject(value) ||
    (merge.kind !== "object" && merge.kind !== "record")
  ) {
    return [];
  }

  const members = entries(value).flatMap(([key, member]) => {
    return listUnstated(
      getMemberMerge(merge, key),
      member,
      statements.map((statement) => {
        return isPlainObject(statement) ? getOwn(statement, key) : undefined;
      }),
      [...path, key],
    );
  });

  const isUnstated = (
    merge.kind === "object" &&
    merge.defaulted &&
    statements.every((statement) => statement === undefined)
  );

  return isUnstated ? [path, ...members] : members;
}
