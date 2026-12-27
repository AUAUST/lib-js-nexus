import { getMemberDeclaration } from "#parts/options/utils/getMemberDeclaration.ts";
import { getMerge } from "#parts/options/utils/getMerge.ts";
import type { LayerMerge } from "#parts/options/types";

/**
 * How the layers of the member `key` combine, under an option combining
 * by `merge`.
 */
export function getMemberMerge(merge: LayerMerge, key: string): LayerMerge {
  switch (merge.kind) {
    case "tree": {
      return merge;
    }
    case "reference": {
      return getMemberMerge(getMerge(merge.target()), key);
    }
    case "object":
    case "record":
    case "list":
    case "replace": {
      return getMerge(getMemberDeclaration(merge, key));
    }
  }
}
