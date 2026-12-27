import { lazy, number, object, optional, picklist, string } from "valibot";

import * as extensions from "@auaust/nexus/extensions";
import * as options from "@auaust/nexus/options";

/**
 * The package as the tests install it, with the valibot it resolves.
 */
export const ownCopy = {
  extensions,
  options,
  valibot: {
    lazy,
    number,
    object,
    optional,
    picklist,
    string,
  },
} as const;
