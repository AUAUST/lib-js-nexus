import { execFileSync } from "node:child_process";
import process from "node:process";
import { pathToFileURL } from "node:url";

import { expect, test } from "vitest";

import { listImportConditions } from "#parts/surfaces/utils/listImportConditions.ts";
import { resolveExport } from "#parts/surfaces/utils/resolveExport.ts";
import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";

const forms: readonly unknown[] = [
  "./a.mjs",
  {
    import: "./a.mjs",
  },
  {},
  {
    "./t/v2": "./a.mjs",
  },
  {
    "./t/v2": null,
  },
  {
    "./t/v2": { require: "./a.mjs" },
  },
  {
    "./t/v2": { browser: "./a.mjs", default: "./b.mjs" },
  },
  {
    "./t/v2": { "require": "./a.mjs", "module-sync": "./b.mjs" },
  },
  {
    "./t/v2": { "node-addons": "./a.mjs", "import": "./b.mjs" },
  },
  {
    "./t/v2": {
      node: { require: "./a.mjs" },
      import: "./b.mjs",
    },
  },
  {
    "./t/v2": { node: null, import: "./b.mjs" },
  },
  {
    "./t/v2": ["../a.mjs", { require: "./a.mjs" }, "./b.mjs"],
  },
  {
    "./t/v2": "../a.mjs",
  },
  {
    "./t/v2": "./node_modules/a.mjs",
  },
  {
    "./*": "./*.mjs",
  },
  {
    "./*": "./a.mjs",
    "./t/*": "./t/*.mjs",
  },
  {
    "./t/v*": "./t/v*.mjs",
    "./t/*": "./a.mjs",
  },
  {
    "./t/*": "./t/*.mjs",
    "./t/v2": null,
  },
  {
    "./t/*": null,
    "./*": "./*.mjs",
  },
  {
    "./t/*2": "./a.mjs",
    "./t/*": "./b.mjs",
  },
  {
    "./t/v2*": "./a.mjs",
  },
];

test("resolves each form of `exports` to the file Node imports", () => {
  const { root, resolve, write } = createTemporaryProject({
    "resolve.mjs": `
      const count = Number(process.argv[2]);

      const resolved = Array.from({ length: count }, (_, index) => {
        try {
          return import.meta.resolve("p" + index + "/t/v2");
        } catch {
          return null;
        }
      });

      console.log(JSON.stringify(resolved));
    `,
  });

  for (const [index, exports] of forms.entries()) {
    const directory = `node_modules/p${index}`;

    write(`${directory}/package.json`, JSON.stringify({ exports }));

    for (const file of ["a.mjs", "b.mjs", "t/v2.mjs"]) {
      write(`${directory}/${file}`, "");
    }
  }

  const expected: unknown = JSON.parse(
    execFileSync(
      process.execPath,
      [resolve("resolve.mjs"), String(forms.length)],
      { cwd: root, encoding: "utf-8" },
    ),
  );

  const conditions = listImportConditions(process.features);

  const resolved = forms.map((exports, index) => {
    const found = resolveExport(exports, "./t/v2", conditions);

    return found === undefined
      ? null
      : pathToFileURL(resolve(`node_modules/p${index}/${found.target}`)).href;
  });

  expect(resolved).toEqual(expected);
});
