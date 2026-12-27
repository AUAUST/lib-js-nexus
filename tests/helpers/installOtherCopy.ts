import { cpSync, realpathSync, symlinkSync } from "node:fs";
import { pathToFileURL } from "node:url";

import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import type { ownCopy } from "#tests/helpers/ownCopy.ts";

type Copy = typeof ownCopy;

/**
 * The built package installed a second time, with a valibot of its own.
 */
export async function installOtherCopy(): Promise<Copy> {
  const { resolve } = createTemporaryProject({
    "package.json": JSON.stringify({ type: "module" }),
    "node_modules/.keep": "",
  });

  cpSync("dist", resolve("dist"), { recursive: true });

  cpSync(
    realpathSync("node_modules/valibot"),
    resolve("node_modules/valibot"),
    {
      recursive: true,
    },
  );

  symlinkSync(
    realpathSync("node_modules/leven"),
    resolve("node_modules/leven"),
  );

  function load(path: string): Promise<unknown> {
    return import(pathToFileURL(resolve(path)).href);
  }

  return {
    extensions: (await load("dist/extensions.mjs")) as Copy["extensions"],
    options: (await load("dist/options.mjs")) as Copy["options"],
    valibot: (await load(
      "node_modules/valibot/dist/index.mjs",
    )) as Copy["valibot"],
  };
}
