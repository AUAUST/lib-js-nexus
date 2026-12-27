import {
  safeParse,
  type BaseIssue,
  type GenericSchema,
  type IssuePathItem,
} from "valibot";

import { isArray } from "@auaust/toolkit";

import type { OptionIssue } from "#parts/options/types";

function isUnknownKeyIssue(issue: BaseIssue<unknown>): boolean {
  return issue.type === "strict_object" && issue.expected === "never";
}

/**
 * Whether it refuses the position of a list for being no key of an object.
 */
function isPositionIssue(issue: BaseIssue<unknown>): boolean {
  return isUnknownKeyIssue(issue) && isArray(issue.path?.at(-1)?.input);
}

function isWholeIssue(issue: BaseIssue<unknown>): boolean {
  return (
    issue.kind !== "schema" ||
    (issue.issues ?? []).some((nested) => {
      return nested.path === undefined && isWholeIssue(nested);
    })
  );
}

function expandUnionIssue(issue: BaseIssue<unknown>): BaseIssue<unknown>[] {
  const branchIssues: BaseIssue<unknown>[] = [];

  for (const nested of issue.issues ?? []) {
    if (nested.path === undefined) {
      if (nested.issues !== undefined) {
        branchIssues.push(...expandUnionIssue({ ...nested, path: issue.path }));
      }

      continue;
    }

    const path: [IssuePathItem, ...IssuePathItem[]] = issue.path === undefined
      ? nested.path
      : [...issue.path, ...nested.path];

    branchIssues.push(
      ...expandUnionIssue({
        ...nested,
        path,
      }),
    );
  }

  const telling = branchIssues.filter((nested) => !isPositionIssue(nested));

  return telling.length === 0 ? [issue] : telling;
}

/**
 * What `schema` makes of `input`, or each reason it refuses it, those of a
 * union's branches standing for the union's own.
 */
export function checkInput<Value>(
  schema: GenericSchema<Value>,
  input: unknown,
):
  | { readonly isValid: true; readonly value: Value }
  | { readonly isValid: false; readonly issues: readonly OptionIssue[] } {
  const result = safeParse(schema, input);

  return result.success
    ? { isValid: true, value: result.output }
    : {
        isValid: false,
        issues: result.issues.flatMap(expandUnionIssue).map((issue) => {
          return {
            path: (issue.path ?? []).map(({ key }) => String(key)),
            message: issue.message,
            isUnknownKey: isUnknownKeyIssue(issue),
            isWhole: isWholeIssue(issue),
          };
        }),
      };
}
