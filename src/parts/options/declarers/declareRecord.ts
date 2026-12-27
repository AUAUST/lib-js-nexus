import { record, type GenericSchema } from "valibot";

import { isPlainObject } from "@auaust/toolkit";
import { entries, freeze } from "@auaust/toolkit/object";

import { createOptionSchema } from "#parts/options/utils/createOptionSchema.ts";
import { createRefusal } from "#parts/options/utils/createRefusal.ts";
import { renderOptionPath } from "#parts/options/utils/renderOptionPath.ts";
import { resolveDefault } from "#parts/options/utils/resolveDefault.ts";
import { runAssertion } from "#parts/options/utils/runAssertion.ts";
import type { Declaration, Default } from "#parts/options/ports";
import type {
  Description,
  LayerMerge,
  RecordDeclaration,
  Resolution,
  VersionedOption,
} from "#parts/options/types";

/**
 * Declares a record option whose keys `key` validates and whose members `value`
 * resolves, each with its key appended to the error path.
 *
 * @throws {TypeError} At resolve, when the input, or its default, is no plain
 * object, a missing input without `optional` included.
 * @throws {OptionsError} At resolve through `readOptions`, naming the source, in
 * place of that error and of what `assertResolved` throws, its cause.
 * @stable
 */
export function declareRecord<
  Input,
  Output,
  Context,
  Fallback extends Readonly<Record<string, Input>> = never,
  Member extends Declaration<Input, Output, Context> = Declaration<
    Input,
    Output,
    Context
  >,
>(
  key: GenericSchema<string>,
  value: Declaration<Input, Output, Context> & Member,
  options?: VersionedOption & {
    /**
     * Describes the option in its schema.
     */
    description?: Description;
    /**
     * The record a missing input resolves to.
     */
    optional?: Default<Fallback, Context>;
    /**
     * Rejects an invalid resolved record, `name` naming the option in errors.
     */
    assertResolved?(
      output: Readonly<Record<string, Output>>,
      name: string,
    ): void;
  },
): RecordDeclaration<
  Member,
  | Readonly<Record<string, Input>>
  | ([NoInfer<Fallback>] extends [never] ? never : undefined),
  Readonly<Record<string, Output>>,
  Context
>;
export function declareRecord(
  key: GenericSchema<string>,
  value: Declaration<unknown, unknown, unknown>,
  options: VersionedOption & {
    description?: Description;
    optional?: Default<unknown, unknown>;
    assertResolved?(
      output: Readonly<Record<string, unknown>>,
      name: string,
    ): void;
  } = {},
): RecordDeclaration<
  Declaration<unknown, unknown, unknown>,
  unknown,
  unknown,
  unknown
> {
  const { optional, assertResolved } = options;

  const schema = createOptionSchema(record(key, value.schema), {
    description: options.description,
    fallback: optional,
    optional: optional !== undefined,
    disabled: false,
    merge: "record",
  });

  function resolve(input: unknown, resolution: Resolution<unknown>): unknown {
    const { context, path } = resolution;

    const source = input === undefined && optional !== undefined
      ? resolveDefault(optional, context)
      : input;

    if (!isPlainObject(source)) {
      throw createRefusal(
        resolution,
        "must be an object",
        new TypeError(`${renderOptionPath(path)} must be an object`),
      );
    }

    const resolved: Record<string, unknown> = {};

    for (const [name, member] of entries(source)) {
      resolved[name] = value.resolve(member, {
        ...resolution,
        path: [...path, name],
      });
    }

    runAssertion(assertResolved, resolved, resolution);

    return freeze(resolved);
  }

  const merge: LayerMerge = {
    kind: "record",
    value,
  };

  return freeze({
    member: value,
    schema,
    merge,
    former: options.former,
    formerNames: options.formerNames,
    resolve,
  });
}
