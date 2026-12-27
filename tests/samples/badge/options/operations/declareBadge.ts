import { custom, picklist, string } from "valibot";

import { declare, declareList, declareObject } from "@auaust/nexus/options";
import { isFunction } from "@auaust/toolkit";

import type { Label } from "#tests/samples/badge/options/types";

export function declareBadge() {
  return declareObject({
    base: declare(string()),
    corner: declare(picklist(["left", "right"]), {
      optional: { value: "right" },
    }),
    label: declare(custom<Label>(isFunction, "must be a function")),
    tags: declareList(string(), {
      optional: { value: ["dev"] },
    }),
  });
}
