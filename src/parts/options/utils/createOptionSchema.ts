import {
  description,
  literal,
  optional,
  pipe,
  union,
  type GenericSchema,
} from "valibot";

import { assemble } from "@auaust/toolkit/array";

import { describeDefault } from "#parts/options/utils/describeDefault.ts";
import { requireCombinable } from "#parts/options/utils/requireCombinable.ts";
import type { Default } from "#parts/options/ports";
import type { Description, LayerMerge } from "#parts/options/types";

/**
 * Wraps `core` into an option's schema, its description ending with the
 * default's `@default` line.
 */
export function createOptionSchema(
  core: GenericSchema,
  options: {
    /**
     * Lines describing the option.
     */
    description: Description | undefined;
    /**
     * The default the `@default` line describes.
     */
    fallback: Default<unknown, never> | undefined;
    /**
     * Whether the schema accepts a missing input.
     */
    optional: boolean;
    /**
     * Whether the schema accepts `false`, disabling the option.
     */
    disabled: boolean;
    /**
     * How the option's sources combine, which sets the objects it accepts.
     */
    merge: LayerMerge["kind"];
  },
): GenericSchema {
  const lines = assemble(
    options.description !== undefined && [options.description].flat(),
    options.fallback !== undefined && [
      `@default ${describeDefault(options.fallback)}`,
    ],
  );

  const flagged = requireCombinable(
    options.disabled ? union([literal(false), core]) : core,
    options.merge,
  );

  const described = lines.length === 0
    ? flagged
    : pipe(flagged, description(lines.join("\n")));

  return options.optional ? optional(described) : described;
}
