import { mkdirSync, symlinkSync } from "node:fs";

import { describe, expect, expectTypeOf, test } from "vitest";

import { createSurfaceOpener } from "@auaust/nexus/surfaces";
import { entries } from "@auaust/toolkit/object";

import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";

interface ToolsV2 {
  read(): string;
  write(text: string): string;
  readonly limit: number;
}

interface Entries {
  "@x/tool/tools/v2": ToolsV2;
}

const evaluated = "Provider code ran";
const stopping = `throw new Error("${evaluated}");`;

const working = `
  export const read = () => "read";
  export const write = (text) => text;
  export const limit = 3;
`;

function install(
  exports: unknown,
  files: Readonly<Record<string, string>> = {},
  at = "node_modules/@x/tool",
) {
  const project = createTemporaryProject({
    "package.json": "{}",
    [`${at}/package.json`]: JSON.stringify({ version: "0.4.0", exports }),
  });

  for (const [path, content] of entries(files)) {
    project.write(`${at}/${path}`, content);
  }

  return project;
}

function openTools(root: string) {
  return createSurfaceOpener<Entries>({ root }).open("@x/tool/tools/v2", [
    "read",
    "write",
  ]);
}

describe("createSurfaceOpener", () => {
  test("gives the named functions, typed", async () => {
    const {
      root,
    } = install({ "./tools/v2": "./v2.mjs" }, { "v2.mjs": working });

    const { functions, refusal } = await openTools(root);

    if (refusal) {
      throw new Error(refusal.message);
    }

    expectTypeOf(functions).toEqualTypeOf<Pick<ToolsV2, "read" | "write">>();
    expect(functions.write(functions.read())).toBe("read");
    expect(functions).not.toHaveProperty("limit");

    const { open } = createSurfaceOpener<Entries>({ root });

    expectTypeOf(open).parameter(0).toEqualTypeOf<"@x/tool/tools/v2">();

    // @ts-expect-error -- the entry exports no function of that name
    const other = await open("@x/tool/tools/v2", ["limit"]);

    expect(other.refusal?.kind).toBe("incomplete");
  });

  test.each([
    [
      "only under `import`",
      {
        "./tools/v2": { import: "./dist/v2.mjs" },
      },
    ],
    [
      "by a pattern",
      {
        "./tools/*": "./dist/*.mjs",
      },
    ],
  ])("opens an entry offered %s", async (_, exports) => {
    const { root } = install(exports, { "dist/v2.mjs": working });

    expect((await openTools(root)).functions?.read()).toBe("read");
  });

  test.each([
    [
      "only former versions",
      { "./tools/v1": "./v1.mjs" },
      "outdated",
      "offers tools as v1, asked for v2: update @x/tool",
    ],
    [
      "only former versions, by a pattern",
      { "./tools/*": "./*.mjs" },
      "outdated",
      "offers tools as v1, asked for v2: update @x/tool",
    ],
    [
      "nothing of the surface",
      { ".": "./v1.mjs" },
      "outdated",
      "offers no version of tools, asked for v2: update @x/tool",
    ],
    [
      "the entry excluded by `null`",
      { "./tools/*": "./*.mjs", "./tools/v2": null },
      "outdated",
      "offers tools as v1, asked for v2: update @x/tool",
    ],
    [
      "only later versions",
      { "./tools/v3": "./v1.mjs", "./tools/v10": "./v1.mjs" },
      "ahead",
      "offers tools as v3, v10, asked for v2: update the package asking for v2",
    ],
    [
      "only a later version, by a pattern over surfaces",
      { "./*/v3": "./v1.mjs" },
      "ahead",
      "offers tools as v3, asked for v2: update the package asking for v2",
    ],
  ])(
    "refuses a package offering %s, running none of its code",
    async (_, exports, kind, ending) => {
      const { root, resolve } = install(exports, { "v1.mjs": stopping });
      const directory = resolve("node_modules/@x/tool");

      expect(await openTools(root)).toEqual({
        refusal: {
          kind,
          entry: "@x/tool/tools/v2",
          package: { name: "@x/tool", version: "0.4.0" },
          directory,
          message: `@x/tool 0.4.0, found in ${directory}, ${ending}`,
        },
      });
    },
  );

  test("tells a missing file, a missing function and a missing package apart", async () => {
    const project = install({ "./tools/v2": "./v2.mjs" });
    const found = `@x/tool 0.4.0, found in ${project.resolve("node_modules/@x/tool")}`;

    expect((await openTools(project.root)).refusal).toMatchObject({
      kind: "broken",
      message: `${found}, lists tools/v2, whose file ${project.resolve("node_modules/@x/tool/v2.mjs")} is missing: reinstall it`,
    });

    project.write(
      "node_modules/@x/tool/v2.mjs",
      `export const read = () => { ${stopping} };`,
    );

    expect((await openTools(project.root)).refusal).toMatchObject({
      kind: "incomplete",
      message: `${found}, lacks write in tools/v2: update @x/tool`,
    });

    const { root } = createTemporaryProject();

    expect((await openTools(root)).refusal).toEqual({
      kind: "absent",
      entry: "@x/tool/tools/v2",
      package: { name: "@x/tool" },
      message: `@x/tool is not installed in ${root}: install it`,
    });
  });

  test("judges the copy the project resolves, from its own location upwards", async () => {
    const project = install(
      { "./tools/v2": "./v2.mjs" },
      { "v2.mjs": working },
    );

    const former = "packages/former";

    project.write(
      `${former}/node_modules/@x/tool/package.json`,
      JSON.stringify({
        version: "0.1.0",
        exports: { "./tools/v1": "./v1.mjs" },
      }),
    );

    mkdirSync(project.resolve("packages/current"));
    mkdirSync(project.resolve("elsewhere"));

    symlinkSync(
      project.resolve("packages/current"),
      project.resolve("elsewhere/linked"),
    );

    const [near, above, linked] = await Promise.all(
      [former, "packages/current", "elsewhere/linked"].map((path) => {
        return openTools(project.resolve(path));
      }),
    );

    expect(near?.refusal?.package.version).toBe("0.1.0");
    expect(above?.functions?.read()).toBe("read");
    expect(linked?.functions?.read()).toBe("read");
  });

  test("lets a failure of the package's own code through", async () => {
    const {
      root,
    } = install({ "./tools/v2": "./v2.mjs" }, { "v2.mjs": stopping });

    await expect(openTools(root)).rejects.toThrow(evaluated);
  });

  test("throws on an entry naming no version", async () => {
    const { open } = createSurfaceOpener<{ "tool/x/v0": ToolsV2 }>({
      root: ".",
    });

    await expect(open("tool/x/v0", ["read"])).rejects.toThrow(
      '"tool/x/v0" is no versioned entry, written <package>/<surface>/v<N>',
    );
  });
});
