import { renderFieldPath } from "#versions/forms/utils/renderFieldPath.ts";
import type { Issue } from "#versions/forms/types";

/**
 * Words why a form cannot read a value, naming the field each issue is in.
 */
export function renderIssues(issues: readonly Issue[]): string {
  return issues
    .map(({ message, path = [] }) => {
      const field = renderFieldPath(path);

      return field === "" ? message : `\`${field}\`: ${message}`;
    })
    .join("; ");
}
