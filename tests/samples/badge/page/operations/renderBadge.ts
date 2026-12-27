import { readOptions, type OptionSource } from "@auaust/nexus/options";

import { declareBadge, owner } from "#tests/samples/badge/options";
import type { BadgePage } from "#tests/samples/badge/page/types";

/**
 * The badge's text in `page`, from the sources its server hands over.
 */
export function renderBadge(
  sources: readonly OptionSource[],
  { width, stated, warn }: BadgePage,
): string {
  const { base, corner, label, tags } = readOptions(declareBadge(), {
    owner,
    sources: [
      {
        name: "the page",
        kind: "statement",
        value: stated,
      },
      ...sources,
    ],
    report({ message }) {
      warn(message);
    },
  }).resolve(undefined);

  return `${corner}: ${label(width)} at ${base} [${tags.join(", ")}]`;
}
