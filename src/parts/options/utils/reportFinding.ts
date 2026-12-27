import { createFinding } from "#parts/options/utils/createFinding.ts";
import { locateOption } from "#parts/options/utils/locateOption.ts";
import type { Finding, ListWarnings } from "#parts/options/types";

/**
 * Reports a warning on the list option `warnings` receives them for.
 */
export function reportFinding(
  warnings: ListWarnings,
  kind: Extract<Finding["kind"], "duplicated" | "unmatched">,
  reason: string,
): void {
  const { path } = warnings;

  warnings.report?.(
    createFinding(kind, locateOption(warnings, path), path, reason),
  );
}
