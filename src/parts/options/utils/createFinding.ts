import { renderOptionPath } from "#parts/options/utils/renderOptionPath.ts";
import type { Finding, OptionPath } from "#parts/options/types";

/**
 * States what `source` gives `option`, `reason` following the option's name.
 */
export function createFinding(
  kind: Finding["kind"],
  source: string,
  option: OptionPath,
  reason: string,
): Finding {
  return {
    key: JSON.stringify([kind, source, option, reason]),
    kind,
    severity: kind === "invalid" ? "refusal" : "warning",
    source,
    option,
    reason,
    message: `${source}: ${renderOptionPath(option)} ${reason}`,
  };
}
