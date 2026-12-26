import type { RenamedFinding } from "#parts/extensions/types";

/**
 * Reports a former name still written.
 */
export function createRenamedFinding({
  source,
  subject,
  former,
  current,
}: Pick<RenamedFinding, "source" | "former" | "current"> & {
  /**
   * What goes by the name, such as `extension`.
   */
  readonly subject: string;
}): RenamedFinding {
  const reason = `it names the ${subject} "${former}", now "${current}"`;

  return {
    key: JSON.stringify(["renamed", source, subject, former]),
    kind: "renamed",
    severity: "notice",
    source,
    former,
    current,
    reason,
    message: `${source}: ${reason}.`,
  };
}
