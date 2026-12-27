import { looseObject } from "valibot";

import { isPlainObject, object } from "@auaust/toolkit";

import { closedObjectSchema } from "#parts/options/schemas/closedObjectSchema.ts";
import { createOptionSchema } from "#parts/options/utils/createOptionSchema.ts";
import { createRefusal } from "#parts/options/utils/createRefusal.ts";
import { indexOptionNames } from "#parts/options/utils/indexOptionNames.ts";
import { layDefault } from "#parts/options/utils/layDefault.ts";
import { renderOptionPath } from "#parts/options/utils/renderOptionPath.ts";
import { resolveDefault } from "#parts/options/utils/resolveDefault.ts";
import { runAssertion } from "#parts/options/utils/runAssertion.ts";
import { ContractError } from "#versions/forms";
import type { Declaration, Default } from "#parts/options/ports";
import type {
  DeclarationEntries,
  Description,
  LayerMerge,
  ObjectContext,
  ObjectDeclaration,
  ObjectInput,
  ObjectResolution,
  Resolution,
  VersionedOption,
} from "#parts/options/types";

/**
 * Declares an object option resolving each of `entries` from its key, and
 * rejecting unknown keys unless `loose` is set.
 *
 * @throws {ContractError} When two of `entries` go or went by one name.
 * @throws {Error} At resolve, when the input is missing and `optional` unset.
 * @throws {TypeError} At resolve, when the input is no plain object.
 * @throws {OptionsError} At resolve through `readOptions`, naming the source, in
 * place of those errors and of what `assert` throws, its cause.
 * @stable
 */
export function declareObject<
  const Entries extends DeclarationEntries,
  Optional = never,
  const Disabled extends object = never,
  DefaultContext = unknown,
  const Loose extends boolean = false,
>(
  entries: Entries,
  options?: VersionedOption & {
    /**
     * Describes the option in its schema.
     */
    description?: Description;
    /**
     * Lets the input be missing: `true` resolves the entries from an empty
     * object, a default from its value.
     */
    optional?: Optional &
      (
        | true
        | Default<
            ObjectInput<Entries> | ([Disabled] extends [never] ? never : false),
            DefaultContext
          >
      );
    /**
     * Lets a `false` input disable the option; the value of any other input
     * gets `enabled: true`.
     */
    disable?: {
      /**
       * The option's value when disabled, given `enabled: false`.
       */
      readonly value: Disabled;
    };
    /**
     * Rejects an invalid input before its entries resolve, `name` naming
     * the option in errors.
     */
    assert?(input: ObjectInput<Entries>, name: string): void;
    /**
     * Accepts unknown keys unvalidated, leaving them out of the resolved value.
     */
    loose?: Loose;
    /**
     * Added to the message rejecting an unknown key, such as where to state it.
     */
    unknown?: string;
  },
): ObjectDeclaration<
  Entries,
  | (ObjectInput<Entries> &
      ([Loose] extends [true] ? Readonly<Record<string, unknown>> : unknown))
  | ([NoInfer<Optional>] extends [never] ? never : undefined)
  | ([NoInfer<Disabled>] extends [never] ? never : false),
  ObjectResolution<Entries, NoInfer<Disabled>>,
  ObjectContext<Entries> & NoInfer<DefaultContext>
>;
export function declareObject(
  entries: Readonly<Record<string, Declaration<unknown, unknown, unknown>>>,
  options: VersionedOption & {
    description?: Description;
    optional?: true | Default<Record<string, unknown> | false, unknown>;
    disable?: { readonly value: object };
    assert?(input: Record<string, unknown>, name: string): void;
    loose?: boolean;
    unknown?: string;
  } = {},
): ObjectDeclaration<
  Readonly<Record<string, Declaration<unknown, unknown, unknown>>>,
  unknown,
  unknown,
  unknown
> {
  const { optional, disable, assert, loose = false, unknown } = options;

  const { disputes } = indexOptionNames(entries);

  if (disputes.length > 0) {
    throw new ContractError(disputes.join("; "));
  }

  const shape = object.record(
    object.entries(entries).map(([key, declaration]) => {
      return [key, declaration.schema] as const;
    }),
  );

  const schema = createOptionSchema(
    loose ? looseObject(shape) : closedObjectSchema(shape, unknown),
    {
      description: options.description,
      fallback: optional === true ? undefined : optional,
      optional: optional !== undefined,
      disabled: disable !== undefined,
      merge: "object",
    },
  );

  const merge: LayerMerge = {
    kind: "object",
    entries,
    defaulted: optional !== undefined && optional !== true,
  };

  function resolve(input: unknown, resolution: Resolution<unknown>): unknown {
    const { context, path } = resolution;

    if (input === undefined && optional === undefined) {
      throw createRefusal(
        resolution,
        "is required",
        new Error(`${renderOptionPath(path)} is required`),
      );
    }

    const { value: source, unstated } = (
      optional === undefined || optional === true
    )
      ? { value: input ?? {}, unstated: resolution.unstated }
      : layDefault(
          merge,
          input,
          () => resolveDefault(optional, context),
          resolution,
        );

    if (disable !== undefined && source === false) {
      return object.freeze({ ...disable.value, enabled: false });
    }

    if (!isPlainObject(source)) {
      throw createRefusal(
        resolution,
        "must be an object",
        new TypeError(`${renderOptionPath(path)} must be an object`),
      );
    }

    runAssertion(assert, source, resolution);

    const resolved: Record<string, unknown> = {};

    for (const [key, declaration] of object.entries(entries)) {
      resolved[key] = declaration.resolve(source[key], {
        ...resolution,
        path: [...path, key],
        unstated,
      });
    }

    return object.freeze(
      disable === undefined ? resolved : { ...resolved, enabled: true },
    );
  }

  return object.freeze({
    entries,
    schema,
    merge,
    former: options.former,
    formerNames: options.formerNames,
    resolve,
  });
}
