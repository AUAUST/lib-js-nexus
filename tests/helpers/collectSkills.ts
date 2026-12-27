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
) {
  return collectExtensions<SkillExtension>(extensions, {
    isActive: () => true,
    choices: new Map(
      Object.entries(choices).map(([name, choice]) => {
        return [name, { statement: `extensions["${name}"]`, choice }];
      }),
    ),
  });
}
