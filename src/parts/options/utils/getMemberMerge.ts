import { getOwn } from "@auaust/toolkit/object";

import type { LayerMerge } from "#parts/options/types";

/**
 * How the layers of the member `key` combine, under an option combining
 * by `merge`.
 */
export function getMemberMerge(merge: LayerMerge, key: string): LayerMerge {
  switch (merge.kind) {
    case "object": {
      return getOwn(merge.entries, key) ?? { kind: "replace" };
    }
    case "record": {
      return merge.value;
    }
    case "tree": {
      return merge;
    }
    case "reference": {
      return getMemberMerge(merge.target(), key);
    }
    case "list":
    case "replace": {
      return { kind: "replace" };
    }
  }
}
