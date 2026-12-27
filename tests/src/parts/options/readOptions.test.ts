import { any, array, number, picklist, string } from "valibot";
import { describe, expect, test } from "vitest";

import {
  declare,
  declareList,
  declareObject,
  declareRecord,
  OptionsError,
  readOptions,
  type Declaration,
  type Finding,
  type OptionSource,
} from "@auaust/nexus/options";

function state(value: unknown, name = "tool.config.ts"): OptionSource {
  return {
    name,
    kind: "statement",
    value,
  };
}

function supply(value: unknown, name = "preset"): OptionSource {
  return {
    name,
    kind: "default",
    value,
  };
}

function read<Input, Output>(
  declaration: Declaration<Input, Output, unknown>,
  ...sources: readonly OptionSource[]
) {
  const findings: Finding[] = [];

  const reading = readOptions(declaration, {
    owner: { name: "@host/tool", version: "5.2.0" },
    sources,
    report(finding) {
      findings.push(finding);
    },
  });

  return {
    ...reading,
    findings,
    value: reading.resolve(undefined),
  };
}

function refuse(
  declaration: Declaration<unknown, unknown, unknown>,
  ...sources: readonly OptionSource[]
): OptionsError {
  try {
    read(declaration, ...sources);
  } catch (error) {
    if (error instanceof OptionsError) {
      return error;
    }

    throw error;
  }

  throw new Error("The options were read");
}

const optionalNumber = declare(number(), {
  optional: { value: 0 },
});

const list = declareList(string(), {
  optional: { value: ["base"] },
});

const defaulted = declareObject(
  {
    a: optionalNumber,
    b: declare(array(number()), {
      optional: { value: [] },
    }),
  },
  {
    optional: {
      explain: "computed",
      compute: () => {
        return { a: 1, b: [1] };
      },
    },
  },
);

const repositories = declareObject({
  repositories: declareRecord(
    string(),
    declareObject({
      repository: declare(string()),
      visibility: declare(picklist(["public", "private"])),
    }),
    {
      optional: {
        value: {},
      },
    },
  ),
});

describe("readOptions", () => {
  test("composes list adjustments, dropping lower items a higher one excludes", () => {
    const { value } = read(
      list,
      state({ append: "b", exclude: ["x"] }),
      supply({ prepend: "p", append: ["a", "x"] }),
    );

    expect(value).toEqual(["p", "base", "a", "b"]);
  });

  test("keeps the list below `true` and none above `false`", () => {
    const managed = declare(any(), {
      merge: { kind: "list" },
    });

    expect(read(managed, state(true), supply(["a"])).value).toEqual(["a"]);
    expect(read(managed, state(false), supply(["a"])).value).toBe(false);
  });

  test("replaces a plain value whole, even one shaped as a list adjustment", () => {
    expect(
      read(declare(any()), state({ append: ["a"] }), supply(["lower"])).value,
    ).toEqual({ append: ["a"] });
  });

  test("merges and traces records per key, a key holding a dot included", () => {
    const { value, origin } = read(
      declareRecord(
        string(),
        declareObject({ x: optionalNumber, y: optionalNumber }),
      ),
      state({
        "a.b": { x: 1 },
      }),
      supply({
        "a.b": { x: 2, y: 2 },
        "c.d": { x: 3 },
      }),
    );

    expect(value).toEqual({
      "a.b": { x: 1, y: 2 },
      "c.d": { x: 3, y: 0 },
    });

    expect(origin(["a.b", "y"])).toEqual({ kind: "default", source: "preset" });
  });

  test("tells a statement, a default source and the declaration apart", () => {
    const { origin } = read(
      declareObject({ list }),
      state({
        list: { append: "app" },
      }),
      supply({
        list: { append: "lower" },
      }),
    );

    expect(origin(["list"], "app")).toEqual({
      kind: "statement",
      source: "tool.config.ts",
    });

    expect(origin(["list"], "lower")).toEqual({
      kind: "default",
      source: "preset",
    });

    expect(origin(["list"], "base")).toEqual({ kind: "declaration" });
  });

  test("lays an object's own default under default sources, not statements", () => {
    const options = declareObject({ defaulted });

    expect(
      read(
        options,
        state({}),
        supply({
          defaulted: { a: 2 },
        }),
      ).value,
    ).toEqual({
      defaulted: { a: 2, b: [1] },
    });

    expect(
      read(
        options,
        state({
          defaulted: { a: 3 },
        }),
      ).value,
    ).toEqual({
      defaulted: { a: 3, b: [] },
    });
  });

  test("warns of an invalid value a higher source overrides", () => {
    const { value, findings } = read(
      declareObject({ a: optionalNumber }),
      state({ a: 1 }),
      supply({ a: "x" }),
    );

    expect(value).toEqual({ a: 1 });

    expect(findings).toMatchObject([
      {
        kind: "overridden",
        severity: "warning",
        source: "preset",
        option: ["a"],
      },
    ]);
  });

  test("reads an object whose parts come from several sources", () => {
    const { findings, input } = read(
      repositories,
      state({
        repositories: {
          a: { repository: "o/a" },
        },
      }),
      supply({
        repositories: {
          a: { visibility: "public" },
        },
      }),
    );

    expect(findings).toEqual([]);

    expect(input).toEqual({
      repositories: {
        a: { repository: "o/a", visibility: "public" },
      },
    });
  });

  test("lists every mistake with its option and source", () => {
    const { message, findings } = refuse(
      repositories,
      state({
        repositories: {
          a: { repository: 1, visibility: "public" },
        },
        repositoris: {},
        other: 1,
      }),
      supply({
        repositories: {
          b: { visibility: "open", repository: "o/b" },
          c: { repository: "o/c" },
        },
      }),
    );

    expect(
      findings.map(({ source, option }) => {
        return [source, option.join("/")];
      }),
    ).toEqual([
      ["tool.config.ts", "repositories/a/repository"],
      ["tool.config.ts", "repositoris"],
      ["preset", "repositories/b/visibility"],
      ["preset", "repositories/c/visibility"],
    ]);

    expect(message).toContain("@host/tool 5.2.0");
    expect(message).toContain('did you mean "repositories"?');
    expect(message).toContain('"other"');
  });

  test("names the source of a list item it refuses", () => {
    const { findings } = refuse(
      declareObject({ list }),
      state({
        list: { append: "a" },
      }),
      supply({
        list: { append: [1] },
      }),
    );

    expect(new Set(findings.map(({ source }) => source))).toEqual(
      new Set(["preset"]),
    );
  });

  test("names the source of an item it adds to the list below", () => {
    const { findings } = refuse(
      declareObject({ list }),
      state({
        list: { append: [1] },
      }),
      supply({
        list: ["a"],
      }),
    );

    expect(findings).toMatchObject([
      { source: "tool.config.ts", option: ["list", "append", "0"] },
    ]);
  });

  test("lists the unknown options of each source, one left undefined included", () => {
    const options = declareObject({ a: optionalNumber });

    const both = refuse(options, state({ other: 1 }), supply({ typo: 2 }));

    expect(both.findings).toMatchObject([
      { source: "tool.config.ts", option: ["other"] },
      { source: "preset", option: ["typo"] },
    ]);

    expect(refuse(options, state({ typo: undefined })).message).toContain(
      'Unknown key "typo"',
    );
  });

  test("names in messages where the option stands", () => {
    expect(() => {
      return readOptions(declare(number()), {
        owner: { name: "tool" },
        path: ["build", "retries"],
        sources: [state("x")],
        report() {},
      });
    }).toThrow("tool.config.ts: build.retries is invalid");
  });

  test("reports once a list's duplicates and unmatched exclusions", () => {
    const {
      value,
      findings,
      resolve,
    } = read(list, state({ append: ["a", "a"], exclude: "x" }));

    resolve(undefined);

    expect(value).toEqual(["base", "a", "a"]);

    expect(findings.map(({ kind }) => kind)).toEqual([
      "unmatched",
      "duplicated",
    ]);
  });

  test("names the source of what is found missing at resolving", () => {
    const {
      findings,
      cause,
    } = refuse(declareObject({ a: declare(any()) }), state({ a: undefined }));

    expect(findings).toMatchObject([
      {
        kind: "invalid",
        source: "tool.config.ts",
        option: ["a"],
      },
    ]);

    expect(cause).toBeInstanceOf(Error);
  });

  test("names the source of what an author's check refuses", () => {
    const refusal = new RangeError("a is too small");

    function assert() {
      throw refusal;
    }

    const checked = declareObject({ a: optionalNumber }, { assert });

    const resolved = declareRecord(string(), optionalNumber, {
      assertResolved: assert,
    });

    for (const declaration of [checked, resolved]) {
      const { message, findings, cause } = refuse(
        declareObject({ checked: declaration }),
        state({}),
        supply({
          checked: { a: 1 },
        }),
      );

      expect(findings).toMatchObject([
        {
          kind: "invalid",
          source: "preset",
          option: ["checked"],
        },
      ]);

      expect(message).toContain("a is too small");
      expect(cause).toBe(refusal);
    }

    expect(() => {
      return checked.resolve({ a: 1 }, { context: undefined, path: [] });
    }).toThrow(refusal);
  });

  test("names the source of what `adjust` refuses, not of a default's failure", () => {
    const failure = new RangeError("out of range");

    function fail(): never {
      throw failure;
    }

    const adjusted = declare(number(), {
      optional: { compute: fail, explain: "a failing default" },
      adjust(input, fallback) {
        return input > 0 ? fail() : fallback();
      },
    });

    const { findings, cause } = refuse(adjusted, state(1));

    expect(findings).toMatchObject([
      { kind: "invalid", source: "tool.config.ts" },
    ]);

    expect(cause).toBe(failure);

    expect(() => read(adjusted, state(0))).toThrow(failure);
  });
});
