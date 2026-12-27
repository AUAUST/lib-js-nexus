import { isPlainObject } from "@auaust/toolkit";
import { getOwn, keys, record } from "@auaust/toolkit/object";

import { getMemberMerge } from "#parts/options/utils/getMemberMerge.ts";
import { getMerge } from "#parts/options/utils/getMerge.ts";
import { mergeListLayers } from "#parts/options/utils/mergeListLayers.ts";
import { takeObjects } from "#parts/options/utils/takeObjects.ts";
import type { LayerMerge, ListWarnings } from "#parts/options/types";

/**
 * The value `layers`, highest precedence first, give an option combining them by
 * `merge`; `undefined` layers set nothing.
 */
export function mergeLayers(
  merge: LayerMerge,
  layers: readonly unknown[],
  warnings: ListWarnings,
): unknown {
  if (merge.kind === "reference") {
    return mergeLayers(getMerge(merge.target()), layers, warnings);
  }

  const set = layers.filter((layer) => layer !== undefined);

  if (merge.kind === "list") {
    return mergeListLayers(set, warnings);
  }

  const [highest] = set;

  if (merge.kind === "replace" || set.length < 2 || !isPlainObject(highest)) {
    return highest;
  }

  const objects = takeObjects(set, (layer) => layer);
  const names = new Set(objects.flatMap((layer) => keys(layer)));

  return record(
    [...names].map((name) => {
      return [
        name,
        mergeLayers(
          getMemberMerge(merge, name),
          objects.map((layer) => getOwn(layer, name)),
          { ...warnings, path: [...warnings.path, name] },
        ),
      ] as const;
    }),
  );
}
