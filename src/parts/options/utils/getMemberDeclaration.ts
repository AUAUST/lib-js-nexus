import { getOwn } from "@auaust/toolkit/object";

import { getMerge } from "#parts/options/utils/getMerge.ts";
import type { Declaration } from "#parts/options/ports";
import type { LayerMerge } from "#parts/options/types";

/**
 * The declaration of the member `key` of an option combining by `merge`,
 * `undefined` when it declares none.
 */
export function getMemberDeclaration(
  merge: LayerMerge,
  key: string,
): Declaration<unknown, unknown, never> | undefined {
  switch (merge.kind) {
    case "object": {
      return getOwn(merge.entries, key);
    }
    case "record": {
      return merge.value;
    }
    case "reference": {
      return getMemberDeclaration(getMerge(merge.target()), key);
    }
    case "tree":
    case "list":
    case "replace":
  }
}
