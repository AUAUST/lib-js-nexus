import type { FieldPath } from "#versions/forms/types/FieldPath.ts";
import type { Issue } from "#versions/forms/types/Issue.ts";

/**
 * What a form reads in a value: a synchronous Standard Schema result, which may
 * also name the fields the form does not know.
 */
export type Reading<Value> =
  | {
      readonly value: Value;
      readonly unknown?: readonly FieldPath[] | undefined;
      readonly issues?: undefined;
    }
  | {
      readonly issues: readonly Issue[];
      readonly unknown?: readonly FieldPath[] | undefined;
    };
