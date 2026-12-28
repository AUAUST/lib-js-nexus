import {
  collectExtensions,
  type ExtensionChoice,
} from "@auaust/nexus/extensions";

import type { SkillExtension } from "#tests/helpers/SkillExtension.ts";

/**
 * The registry of `extensions`, all active, as `choices` take them.
 */
export function collectSkills(
  extensions: readonly SkillExtension[],
  choices: Readonly<Record<string, ExtensionChoice>> = {},
  options: Pick<
    Parameters<typeof collectExtensions<SkillExtension>>[1],
    "leavesOutRefused"
  > = {},
) {
  return collectExtensions<SkillExtension>(extensions, {
    ...options,
    isActive: () => true,
    choices: new Map(
      Object.entries(choices).map(([name, choice]) => {
        return [name, { statement: `extensions["${name}"]`, choice }];
      }),
    ),
  });
}
