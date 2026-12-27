import { cpSync, symlinkSync } from "node:fs";
import { pathToFileURL } from "node:url";

import { number, string } from "valibot";
import { expect, test } from "vitest";

import * as installed from "@auaust/nexus/options";

import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";

test("reads a declaration made through another installed copy", async () => {
  const { resolve } = createTemporaryProject({
    "package.json": JSON.stringify({ type: "module" }),
  });

  cpSync("dist", resolve("dist"), { recursive: true });
  symlinkSync(`${process.cwd()}/node_modules`, resolve("node_modules"));

  const other = (await import(
    pathToFileURL(resolve("dist/options.mjs")).href
  )) as typeof installed;

  expect(other.declareObject).not.toBe(installed.declareObject);

  const number0 = other.declare(number(), {
    optional: { value: 0 },
  });

  const options = other.declareObject({
    size: other.declareObject(
      {
        width: number0,
        height: number0,
      },
      {
        optional: {
          value: { width: 1, height: 2 },
        },
      },
    ),
  });

  const retries = other.declare(number(), {
    formerNames: ["attempts"],
    former: [
      {
        schema: string(),
        upgrade: (written: string) => {
          return { value: Number(written) };
        },
      },
    ],
  });

  const renamed = other.declareObject({ retries });

  const { input } = installed.readOptions(renamed, {
    owner: {
      name: "tool",
    },
    sources: [
      {
        name: "tool.config.ts",
        kind: "statement",
        value: { attempts: "3" },
      },
    ],
    report() {},
  });

  expect(input).toEqual({ retries: 3 });

  const { resolve: resolveOptions, entry } = installed.readOptions(options, {
    owner: {
      name: "tool",
    },
    sources: [
      {
        name: "preset",
        kind: "default",
        value: {
          size: { width: 3 },
        },
      },
    ],
    report() {},
  });

  expect(resolveOptions(undefined)).toEqual({
    size: { width: 3, height: 2 },
  });

  expect(entry("size").resolve(undefined)).toEqual({ width: 3, height: 2 });
});
