import { renderOptionPath } from "#parts/options/utils/renderOptionPath.ts";
import type { OptionPath, ValueFinding } from "#parts/options/types";

const severities = {
  invalid: "refusal",
  stopped: "refusal",
  misupgraded: "refusal",
  overridden: "warning",
  duplicated: "warning",
  unmatched: "warning",
  unknown: "warning",
  lost: "warning",
  upgraded: "notice",
} as const satisfies Record<ValueFinding["kind"], ValueFinding["severity"]>;

/**
 * States what `source` gives `option`, `reason` following the option's name.
 */
export function createFinding(
  kind: ValueFinding["kind"],
  source: string,
  option: OptionPath,
  reason: string,
): ValueFinding {
  return {
    key: JSON.stringify([kind, source, option, reason]),
    kind,
    severity: severities[kind],
    source,
    option,
    reason,
    message: `${source}: ${renderOptionPath(option)} ${reason}`,
  };
}
