import type { StandardSchemaV1 } from "@standard-schema/spec";

import { isPromise } from "@auaust/toolkit";

import { ContractError } from "#versions/forms/errors/ContractError.ts";
import { listOmittedFields } from "#versions/forms/utils/listOmittedFields.ts";
import type { Form, FormSource } from "#versions/forms/types";

function isSchema<Value>(
  source: FormSource<Value>,
): source is StandardSchemaV1<unknown, Value> {
  return "~standard" in source;
}

/**
 * Gives the form `source` states; one made from a schema calls unknown each field
 * the schema's output lacks.
 *
 * @throws {ContractError} On reading, when the schema validates asynchronously.
 */
export function resolveForm<Value>(source: FormSource<Value>): Form<Value> {
  if (!isSchema(source)) {
    return source;
  }

  return {
    read(value) {
      const result = source["~standard"].validate(value);

      if (isPromise(result)) {
        void result;

        throw new ContractError(
          "a schema of its entries validates asynchronously, where only a synchronous one can serve",
        );
      }

      return result.issues === undefined
        ? {
            value: result.value,
            unknown: listOmittedFields(value, result.value),
          }
        : { issues: result.issues };
    },
  };
}
