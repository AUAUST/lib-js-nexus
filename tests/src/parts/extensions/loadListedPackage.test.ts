import { describe, expect, test } from "vitest";

import {
  collectExtensions,
  loadListedPackage,
  type EntryShape,
  type ExtensionShape,
  type InstalledPackage,
} from "@auaust/nexus/extensions";

interface TestExtension extends ExtensionShape<
  Readonly<Record<string, EntryShape>>
> {}

const host: TestExtension = {
  name: "host",
  package: {
    name: "@host/tool",
    version: "5.2.0",
  },
  owns: {
    slots: {
      skills: {
        packages: {
          path: "agents",
          key: "skills",
          flags: ["trusted"],
        },
      },
      rules: {
        packages: { path: "agents", key: "rules" },
      },
      loaders: {
        packages: { path: "loader" },
      },
    },
  },
};

function install(modules: Readonly<Record<string, unknown>>): InstalledPackage {
  return {
    version: "1.4.0",
    root: "file:///project/node_modules/library/",
    locate(path) {
      const found = path in modules
        ? {
            package: "library",
            specifier: `library/${path}`,
            load: () => modules[path],
          }
        : undefined;

      return Promise.resolve(found);
    },
  };
}

function load(
  found: InstalledPackage | undefined,
  { name = "library", statement }: { name?: string; statement?: string } = {},
) {
  return loadListedPackage(name, {
    find: () => Promise.resolve(found),
    source: "host.config.ts",
    extensions: [host],
    statement,
  });
}

describe("loadListedPackage", () => {
  test("gives a package's entries and flags, collected as an extension's", async () => {
    const listed = await load(
      install({
        agents: { skills: [{ name: "guide" }], trusted: true },
        loader: "unread",
      }),
    );

    expect(listed).toMatchObject({
      name: "library",
      root: "file:///project/node_modules/library/",
      flags: ["trusted"],
      contributes: {
        skills: [{ name: "guide" }],
        loaders: [{ package: "library", specifier: "library/loader" }],
      },
    });

    const registry = collectExtensions<TestExtension>([host, listed], {
      isActive: () => true,
    });

    expect(registry.registered("skills")).toEqual([
      {
        entry: { name: "guide" },
        extension: listed,
      },
    ]);
  });

  test("reports every fault of a payload at once", async () => {
    await expect(
      load(
        install({
          agents: {
            skills: [{ name: "guide", run: () => true }, "text"],
            rules: "none",
            trusted: "yes",
          },
        }),
      ),
    ).rejects.toThrow(
      [
        'Invalid package "library", to fix there or remove from `extensions`:',
        '"skills" of its ./agents export holds "0.run", which is not plain data',
        '"rules" of its ./agents export must be a list, or an object stating a version and `entries`',
        '"trusted" of its ./agents export must be a boolean',
      ].join("\n"),
    );
  });

  test.each([
    [{}, "it exports none of the paths extensions read"],
    [
      {
        agents: {},
      },
      "its ./agents export holds none of: skills, rules",
    ],
    [
      {
        agents: [],
      },
      "its ./agents export has no object as default export",
    ],
  ])(
    "fails on a package offering nothing a slot reads: %o",
    async (modules, message) => {
      await expect(load(install(modules))).rejects.toThrow(message);
    },
  );

  test("fails on a package not installed, naming where the config lists it", async () => {
    await expect(load(undefined)).rejects.toThrow(
      'Package "library", listed in the extensions of host.config.ts, is not installed',
    );

    await expect(
      load(install({}), {
        name: "./local",
        statement: 'extensions["./local"]',
      }),
    ).rejects.toThrow(
      'extensions["./local"] in host.config.ts names neither a registered extension nor an installed package; registered extensions: host',
    );
  });
});
