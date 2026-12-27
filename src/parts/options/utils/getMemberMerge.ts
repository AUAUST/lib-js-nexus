import { getOwn } from "@auaust/toolkit/object";

import { getMerge } from "#parts/options/utils/getMerge.ts";
import type { LayerMerge } from "#parts/options/types";

/**
 * How the layers of the member `key` combine, under an option combining
 * by `merge`.
 */
export function getMemberMerge(merge: LayerMerge, key: string): LayerMerge {
  switch (merge.kind) {
    case "object": {
      return getMerge(getOwn(merge.entries, key));
    }
    case "record": {
      return getMerge(merge.value);
    }
    case "tree": {
      return merge;
    }
    case "reference": {
      return getMemberMerge(getMerge(merge.target()), key);
    }
    case "list":
    case "replace": {
      return { kind: "replace" };
    }
  }
}
