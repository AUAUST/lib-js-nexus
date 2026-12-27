import type { GenericSchema } from "valibot";

import type {
  LayerMerge,
  Resolution,
  VersionedOption,
} from "#parts/options/types";

/**
 * An option's contract: the schema its input must pass, and how that input
 * resolves into the option's value.
 */
export interface Declaration<Input, Output, Context> extends VersionedOption {
  /**
   * Validates the option's input without the resolve context, before it resolves.
   */
  readonly schema: GenericSchema<Input>;
  /**
   * How the sources of the option combine; unset, the highest one replaces
   * the others.
   */
  readonly merge?: LayerMerge;
  /**
   * Turns input `schema` validated into the option's value, applying defaults.
   *
   * @throws When the input fails a context-dependent check or a required
   * value is missing.
   */
  resolve(input: unknown, resolution: Resolution<Context>): Output;
}
