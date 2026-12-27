import { is, string } from "valibot";
import { describe, expect, test, vi } from "vitest";

import {
  declareList,
  listOptionSchema,
  readOptions,
  resolveListOption,
  type Finding,
} from "@auaust/nexus/options";

const defaults = ["a", "b", "c"] as const;

const silent = { path: ["list"] };

function getDefaults(): readonly string[] {
  return defaults;
}

describe("resolveListOption", () => {
  test("returns the defaults when the option is omitted or true", () => {
    expect(resolveListOption(undefined, getDefaults, silent)).toBe(defaults);

    expect(resolveListOption(true, getDefaults, silent)).toBe(defaults);
  });

  test("replaces the defaults without computing them", () => {
    const compute = vi.fn(getDefaults);

    expect(resolveListOption(["x"], compute, silent)).toEqual(["x"]);
    expect(resolveListOption("y", compute, silent)).toEqual(["y"]);
    expect(resolveListOption(false, compute, silent)).toBe(false);
    expect(compute).not.toHaveBeenCalled();
  });

  test("excludes, then prepends and appends", () => {
    expect(
      resolveListOption(
        {
          prepend: "x",
          append: ["y", "z"],
          exclude: ["b"],
        },
        getDefaults,
        silent,
      ),
    ).toEqual(["x", "a", "c", "y", "z"]);

    expect(resolveListOption({}, getDefaults, silent)).toEqual(defaults);
  });

  test("warns about duplicates and unmatched exclusions without fixing them", () => {
    const findings: Finding[] = [];

    expect(
      resolveListOption(
        {
          append: "a",
          exclude: "d",
        },
        getDefaults,
        {
          path: ["code", "files"],
          report(finding) {
            findings.push(finding);
          },
        },
      ),
    ).toEqual(["a", "b", "c", "a"]);

    expect(findings).toMatchObject([
      {
        kind: "unmatched",
        option: ["code", "files"],
        reason: "excludes d, absent from its defaults",
      },
      {
        kind: "duplicated",
        option: ["code", "files"],
        reason: "lists a more than once",
      },
    ]);
  });
});

test("listOptionSchema refuses booleans and unknown keys", () => {
  const schema = listOptionSchema(string());

  expect(is(schema, { append: "a" })).toBe(true);
  expect(is(schema, false)).toBe(false);
  expect(is(schema, { replace: [] })).toBe(false);
});

test("declareList computes no default an input replaces", () => {
  const compute = vi.fn(getDefaults);

  const list = declareList(string(), {
    optional: { explain: "computed", compute },
  });

  const { resolve } = readOptions(list, {
    owner: {
      name: "tool",
    },
    sources: [
      {
        name: "tool.config.ts",
        kind: "statement",
        value: ["x"],
      },
    ],
    report() {},
  });

  expect(resolve(undefined)).toEqual(["x"]);
  expect(compute).not.toHaveBeenCalled();
});
