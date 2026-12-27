import type { GenericSchema, InferInput, InferOutput } from "valibot";

import { freeze } from "@auaust/toolkit/object";

import { createOptionSchema } from "#parts/options/utils/createOptionSchema.ts";
import { createRefusal } from "#parts/options/utils/createRefusal.ts";
import { renderOptionPath } from "#parts/options/utils/renderOptionPath.ts";
import { resolveDefault } from "#parts/options/utils/resolveDefault.ts";
import { runAdjustment } from "#parts/options/utils/runAdjustment.ts";
import { validate } from "#parts/options/utils/validate.ts";
import type { Declaration, Default } from "#parts/options/ports";
import type {
  DefaultValue,
  Description,
  Resolution,
  ValueMerge,
  VersionedOption,
} from "#parts/options/types";

type Unless<Flag, Value> = [Flag] extends [never] ? never : Value;

/**
 * Declares an option whose input `base` validates and `adjust` turns
 * into its value.
 *
 * @throws {Error} At resolve, when `schema` fails.
 * @stable
 */
export function declare<
  Base extends GenericSchema,
  Resolved,
  const Fallback,
  const Disabled = never,
  Context = unknown,
>(
  base: Base,
  options: VersionedOption & {
    /**
     * Describes the option in its schema, above the default's explanation.
     */
    description?: Description;
    /**
     * How the option's sources combine; `replace` by default.
     */
    merge?: ValueMerge;
    /**
     * Narrows the input against the resolve context, at resolve.
     */
    schema?(context: Context): GenericSchema<InferInput<Base>>;
    /**
     * The value of a missing input, and the default `fallback` returns
     * to `adjust`.
     */
    optional: Default<Fallback, Context>;
    /**
     * Lets a `false` input disable the option.
     */
    disable?: {
      /**
       * The option's value when disabled.
       */
      readonly value: Disabled;
    };
    /**
     * Turns the validated input into the option's value.
     *
     * @throws {Error} To refuse the input, whose source the error then names.
     */
    adjust(
      input: InferOutput<Base>,
      fallback: () => DefaultValue<Fallback, InferOutput<Base>>,
      resolution: Resolution<Context>,
    ): Resolved;
  },
): Declaration<
  InferInput<Base> | undefined | Unless<NoInfer<Disabled>, false>,
  | NoInfer<Resolved>
  | DefaultValue<NoInfer<Fallback>, NoInfer<Resolved>>
  | NoInfer<Disabled>,
  NoInfer<Context>
>;
/**
 * Declares an option whose value is its input as `base` validates it.
 *
 * @throws {Error} At resolve, when the input is missing without `optional`,
 * or `schema` fails.
 * @stable
 */
export function declare<
  Base extends GenericSchema,
  const Fallback = never,
  const Disabled = never,
  Context = unknown,
>(
  base: Base,
  options?: VersionedOption & {
    /**
     * Describes the option in its schema, above the default's explanation.
     */
    description?: Description;
    /**
     * How the option's sources combine; `replace` by default.
     */
    merge?: ValueMerge;
    /**
     * Narrows the input against the resolve context, at resolve.
     */
    schema?(context: Context): GenericSchema<InferInput<Base>>;
    /**
     * The value of a missing input; without it, the input is required.
     */
    optional?: Default<Fallback, Context>;
    /**
     * Lets a `false` input disable the option.
     */
    disable?: {
      /**
       * The option's value when disabled.
       */
      readonly value: Disabled;
    };
  },
): Declaration<
  | InferInput<Base>
  | Unless<NoInfer<Fallback>, undefined>
  | Unless<NoInfer<Disabled>, false>,
  | InferOutput<Base>
  | DefaultValue<NoInfer<Fallback>, InferOutput<Base>>
  | NoInfer<Disabled>,
  NoInfer<Context>
>;
export function declare(
  base: GenericSchema,
  options: VersionedOption & {
    description?: Description;
    merge?: ValueMerge;
    schema?(context: unknown): GenericSchema;
    optional?: Default<unknown, unknown>;
    disable?: { readonly value: unknown };
    adjust?(
      input: unknown,
      fallback: () => unknown,
      resolution: Resolution<unknown>,
    ): unknown;
  } = {},
): Declaration<unknown, unknown, unknown> {
  const {
    schema: narrow,
    optional,
    disable,
    adjust,
    merge = { kind: "replace" },
    former,
    formerNames,
  } = options;

  function create(core: GenericSchema) {
    return createOptionSchema(core, {
      description: options.description,
      fallback: optional,
      optional: optional !== undefined,
      disabled: disable !== undefined,
      merge: merge.kind,
    });
  }

  function resolve(input: unknown, resolution: Resolution<unknown>): unknown {
    const { context, path } = resolution;

    const value = narrow === undefined
      ? input
      : validate(create(narrow(context)), input, resolution);

    if (disable !== undefined && value === false) {
      return disable.value;
    }

    if (value === undefined) {
      if (optional === undefined) {
        throw createRefusal(
          resolution,
          "is required",
          new Error(`${renderOptionPath(path)} is required`),
        );
      }

      return resolveDefault(optional, context);
    }

    if (adjust === undefined) {
      return value;
    }

    return runAdjustment(
      adjust,
      value,
      () => {
        if (optional === undefined) {
          throw new Error(`${renderOptionPath(path)} has no default`);
        }

        return resolveDefault(optional, context);
      },
      resolution,
    );
  }

  return freeze({
    schema: create(base),
    merge,
    former,
    formerNames,
    resolve,
  });
}
