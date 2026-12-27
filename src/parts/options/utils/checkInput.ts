import {
  safeParse,
  type BaseIssue,
  type GenericSchema,
  type IssuePathItem,
} from "valibot";

import type { OptionIssue } from "#parts/options/types";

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

  return branchIssues.length === 0 ? [issue] : branchIssues;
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
            isUnknownKey: (
              issue.type === "strict_object" && issue.expected === "never"
            ),
          };
        }),
      };
}
