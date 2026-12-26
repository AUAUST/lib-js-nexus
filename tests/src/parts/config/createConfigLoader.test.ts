import { describe, expect, expectTypeOf, test } from "vitest";

import {
  createConfigLoader,
  type ConfigLoaderOptions,
} from "@auaust/nexus/config";

import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";

const climbing = {
  name: "tool",
  createRootCheck: () => {
    return () => false;
  },
};

describe("createConfigLoader", () => {
  test("climbs to the config of the project holding the start directory", async () => {
    const project = createTemporaryProject({
      ".config/tool.ts": "export default () => ({ value: 1 });\n",
      "src/.gitkeep": "",
    });

    const found = {
      root: project.root,
      file: project.resolve(".config/tool.ts"),
      input: { value: 1 },
    };

    const loader = createConfigLoader(climbing);

    expect(await loader.load(project.resolve("src"))).toEqual(found);
    expect(await loader.load(project.resolve(".config"))).toEqual(found);
  });

  test("takes the start directory as the root without a root check", async () => {
    const project = createTemporaryProject({
      "tool.config.js": "export default {};\n",
      "src/.gitkeep": "",
    });

    const start = project.resolve("src");

    expect(await createConfigLoader({ name: "tool" }).load(start)).toEqual({
      root: start,
      file: undefined,
      input: undefined,
    });
  });

  test("climbs or not as one call asks, the root check stating where it ends", async () => {
    const project = createTemporaryProject({
      "tool.config.js": "export default {};\n",
      "package/src/.gitkeep": "",
    });

    const start = project.resolve("package/src");
    const root = project.resolve("package");

    const loader = createConfigLoader({
      name: "tool",
      createRootCheck: () => {
        return (directory) => directory === root;
      },
      missing: (missed) => `none in ${missed}`,
    });

    expect(await loader.load(start)).toMatchObject({
      input: `none in ${root}`,
    });

    expect(await loader.load(start, { searchParents: false })).toMatchObject({
      input: `none in ${start}`,
    });
  });

  test("needs `missing` where `undefined` cannot stand for a config", () => {
    expectTypeOf(createConfigLoader<string>)
      .parameter(0)
      .toExtend<{ readonly missing: unknown }>();

    expectTypeOf<{ readonly name: string }>().toExtend<
      ConfigLoaderOptions<string | undefined>
    >();
  });

  test("refuses to climb without a root check", async () => {
    const { root } = createTemporaryProject();

    await expect(
      createConfigLoader({ name: "tool" }).load(root, { searchParents: true }),
    ).rejects.toThrow("createRootCheck");
  });

  test.for([
    ["tool.config.js", "tool.config.mjs"],
    ["tool.config.ts", ".config/tool.ts"],
    [".config/tool.json", ".config/tool.config.json"],
  ] as const)("refuses %s beside %s, naming both", async ([first, second]) => {
    const project = createTemporaryProject({ [first]: "{}", [second]: "{}" });

    const loading = createConfigLoader({ name: "tool" }).load(project.root);

    await expect(loading).rejects.toThrow(project.resolve(first));

    await expect(loading).rejects.toThrow(project.resolve(second));
  });

  test.for([
    [".js", (value: number) => `export default { value: ${value} };`],
    [".ts", (value: number) => `export default { value: ${value} as number };`],
    [".mjs", (value: number) => `export default { value: ${value} };`],
    [".cjs", (value: number) => `module.exports = { value: ${value} };`],
    [
      ".mts",
      (value: number) => {
        return `export default { value: ${value} as number };`;
      },
    ],
    [
      ".cts",
      (value: number) => {
        return `module.exports = { value: ${value} };`;
      },
    ],
    [".json", (value: number) => `{ "value": ${value} }`],
    [".jsonc", (value: number) => `{ "value": ${value} } // comment`],
    [".json5", (value: number) => `{ value: ${value} }`],
    [".yaml", (value: number) => `value: ${value}`],
    [".yml", (value: number) => `value: ${value}`],
    [".toml", (value: number) => `value = ${value}`],
  ] as const)(
    "reads an edited %s config once refreshed",
    async ([extension, write]) => {
      const file = `tool.config${extension}`;

      const project = createTemporaryProject({
        "package.json": '{ "type": "module" }',
        [file]: write(1),
      });

      const loader = createConfigLoader({ name: "tool" });

      const first = await loader.load(project.root);

      expect(first).toMatchObject({
        input: { value: 1 },
      });

      project.write(file, write(2));

      expect(await loader.load(project.root)).toBe(first);

      loader.refresh(project.root);

      expect(await loader.load(project.root)).toMatchObject({
        input: { value: 2 },
      });
    },
  );

  test("reads a config that threw once fixed and refreshed", async () => {
    const project = createTemporaryProject({
      "tool.config.js": 'throw new Error("broken");\n',
    });

    const loader = createConfigLoader({ name: "tool" });

    await expect(loader.load(project.root)).rejects.toThrow("broken");

    project.write("tool.config.js", "export default { value: 1 };\n");
    loader.refresh(project.root);

    expect(await loader.load(project.root)).toMatchObject({
      input: { value: 1 },
    });
  });

  test("never restores the config a refresh dropped while it was read", async () => {
    const project = createTemporaryProject({
      "tool.config.ts": "globalThis.toolReading?.();\nawait globalThis.toolReleased;\n\nexport default { value: 1 };\n",
    });

    const reading = Promise.withResolvers<undefined>();
    const released = Promise.withResolvers<undefined>();

    Object.assign(globalThis, {
      toolReading: () => {
        reading.resolve(undefined);
      },
      toolReleased: released.promise,
    });

    const loader = createConfigLoader({ name: "tool" });
    const pending = loader.load(project.root);

    await reading.promise;

    project.write("tool.config.ts", "export default { value: 2 };\n");
    loader.refresh(project.root);
    released.resolve(undefined);

    await pending;

    expect(await loader.load(project.root)).toMatchObject({
      input: { value: 2 },
    });
  });

  test("drops the root least recently loaded beyond its bound", async () => {
    const loader = createConfigLoader({ name: "tool" });

    const { root } = createTemporaryProject();

    const first = await loader.load(root);

    expect(await loader.load(root)).toBe(first);

    for (let index = 0; index < 100; index += 1) {
      await loader.load(`${root}/${index}`);
    }

    expect(await loader.load(root)).not.toBe(first);
  });
});
