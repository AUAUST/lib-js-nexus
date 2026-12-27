import * as installed from "@auaust/nexus/extensions";

import type { SkillExtension } from "#tests/helpers/SkillExtension.ts";

/**
 * The package `@guest/skills` exporting `agents`, listed in the config of `host`,
 * as `loadListedPackage` reads it.
 */
export function listGuestPackage(
  host: SkillExtension,
  agents: Readonly<Record<string, unknown>>,
  {
    loadListedPackage,
  }: Pick<typeof installed, "loadListedPackage"> = installed,
) {
  return loadListedPackage("@guest/skills", {
    find: () => {
      return Promise.resolve({
        version: "1.4.0",
        root: "file:///project/node_modules/@guest/skills/",
        locate: () => {
          return Promise.resolve({
            package: "@guest/skills",
            specifier: "@guest/skills/agents",
            load: () => agents,
          });
        },
      });
    },
    source: "host.config.ts",
    extensions: [host],
    statement: undefined,
  });
}
