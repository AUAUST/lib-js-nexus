import { execFile } from "node:child_process";
import { promisify } from "node:util";

import { expect, test } from "vitest";

import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";

const script = `
  import { writeFileSync } from "node:fs";
  import { createConfigLoader } from "#parts/config";

  const [root, file] = process.argv.slice(1);
  const loader = createConfigLoader({ name: "tool" });

  await loader.load(root);
  writeFileSync(file, "module.exports = { value: 2 };");
  loader.refresh(root);

  console.log(JSON.stringify((await loader.load(root)).input));
`;

test("reads an edited CommonJS config once refreshed, in plain Node", async () => {
  const project = createTemporaryProject({
    "tool.config.cjs": "module.exports = { value: 1 };",
  });

  const { stdout } = await promisify(execFile)(process.execPath, [
    "--input-type=module",
    "--eval",
    script,
    project.root,
    project.resolve("tool.config.cjs"),
  ]);

  expect(JSON.parse(stdout)).toEqual({ value: 2 });
});
