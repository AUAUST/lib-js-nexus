import { isPlainObject } from "@auaust/toolkit";

import { getAtPath } from "#parts/options/utils/getAtPath.ts";
import { isUnderPath } from "#parts/options/utils/isUnderPath.ts";
import { mergeLayers } from "#parts/options/utils/mergeLayers.ts";
import type { LayerMerge, Resolution } from "#parts/options/types";

/**
 * An object option's input over its declared default, which stands in for a
 * missing input and lies under one only default sources set.
 */
export function layDefault(
  merge: LayerMerge,
  input: unknown,
  getDefault: () => unknown,
  resolution: Resolution<unknown>,
): Pick<Resolution<unknown>, "unstated"> & { readonly value: unknown } {
  const { path, unstated = [] } = resolution;

  if (input === undefined) {
    return { value: getDefault(), unstated };
  }

  const isUnstated = unstated.some((object) => {
    return object.length === path.length && isUnderPath(object, path);
  });

  if (!isUnstated || !isPlainObject(input)) {
    return { value: input, unstated };
  }

  const declared = getDefault();

  return {
    value: mergeLayers(merge, [input, declared], resolution),
    unstated: unstated.filter((object) => {
      return (
        !isUnderPath(object, path) ||
        getAtPath(declared, object.slice(path.length)) === undefined
      );
    }),
  };
}
