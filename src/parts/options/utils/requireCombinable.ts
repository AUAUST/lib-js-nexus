import { config, custom, type GenericSchema } from "valibot";

import { isArray, isObject, isPlainObject } from "@auaust/toolkit";

import type { LayerMerge } from "#parts/options/types";

const unnamed: ReadonlySet<string> = new Set(["null", "Object"]);

const refusal = custom<never>(
  () => false,
  ({ received }) => {
    return `Invalid type: Expected a plain object but received ${unnamed.has(received) ? "another object" : received}`;
  },
);

function isCombinable(merge: LayerMerge["kind"], value: unknown): boolean {
  if (!isObject(value) || isPlainObject(value)) {
    return true;
  }

  return merge === "list" && isArray(value);
}

/**
 * `schema`, its structure kept, refusing the objects that sources merged by
 * `merge` cannot combine: those that are not plain, but the arrays of a list.
 */
export function requireCombinable(
  schema: GenericSchema,
  merge: LayerMerge["kind"],
): GenericSchema {
  if (merge !== "object" && merge !== "record" && merge !== "list") {
    return schema;
  }

  return config(
    {
      ...schema,
      "~run"(dataset, settings) {
        return isCombinable(merge, dataset.value)
          ? schema["~run"](dataset, settings)
          : refusal["~run"](dataset, settings);
      },
    },
    {},
  );
}
