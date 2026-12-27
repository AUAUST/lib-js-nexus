import { runInNewContext } from "node:vm";

import { any, array, maxValue, number, picklist, pipe, string } from "valibot";
import { describe, expect, expectTypeOf, test } from "vitest";

import {
  declare,
  declareList,
  declareObject,
  declareRecord,
  declareReference,
  describeDefault,
  OptionsError,
  readOptions,
  renderOptionPath,
  type Declaration,
  type Finding,
  type OptionSource,
} from "@auaust/nexus/options";

import { catchFrom } from "#tests/helpers/catchFrom.ts";

import * as helpers from "#tests/helpers/catchFrom.ts";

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

function catchRefusal(run: () => unknown): OptionsError {
  const error = catchFrom(run);

  if (error instanceof OptionsError) {
    return error;
  }

  throw new Error("Nothing was refused", { cause: error });
}

function refuse(
  declaration: Declaration<unknown, unknown, unknown>,
  ...sources: readonly OptionSource[]
): OptionsError {
  return catchRefusal(() => read(declaration, ...sources));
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

  describe("given an invalid value under a higher source's object", () => {
    const nested = declareObject({
      record: declareRecord(
        string(),
        declareReference(() => defaulted),
      ),
    });

    test.for([
      ["a text", "text"],
      ["a map", new Map([["b", 3]])],
      ["a `false` it does not accept", false],
    ])("combines what lies below %s", ([, invalid]) => {
      const at = (value: unknown) => {
        return {
          record: { x: value },
        };
      };

      const cases: readonly (readonly [
        Declaration<unknown, unknown, unknown>,
        (value: unknown) => unknown,
        readonly string[],
      ])[] = [
        [defaulted, (value) => value, []],
        [nested, at, ["record", "x"]],
      ];

      for (const [declaration, place, path] of cases) {
        const reading = read(
          declaration,
          state(place({ a: 1 })),
          state(place(invalid), "shared"),
          supply(place({ b: [3] })),
        );

        expect(reading.input).toEqual(place({ a: 1, b: [3] }));

        expect(reading.origin([...path, "b"])).toEqual({
          kind: "default",
          source: "preset",
        });

        expect(reading.findings).toMatchObject([
          {
            kind: "overridden",
            source: "shared",
            option: path,
          },
        ]);
      }
    });

    test("still refuses what is invalid below it", () => {
      expect(
        refuse(
          defaulted,
          state({ a: 1 }),
          state("text", "shared"),
          supply({ b: "x" }),
        ).findings,
      ).toMatchObject([
        {
          kind: "invalid",
          source: "preset",
          option: ["b"],
        },
      ]);
    });

    test("lays the declared default as if a statement had not given it", () => {
      const { value } = read(defaulted, supply({ a: 2 }), state("text"));

      expect(value).toEqual({ a: 2, b: [1] });
    });

    test("refuses it where the higher object leaves its place unset", () => {
      expect(
        refuse(
          nested,
          state({
            record: {
              y: {},
            },
          }),
          supply({
            record: { x: "text" },
          }),
        ).findings,
      ).toMatchObject([
        {
          kind: "invalid",
          source: "preset",
          option: ["record", "x"],
        },
      ]);
    });

    test("hides what lies below a `false` it accepts", () => {
      const disabling = declareObject(
        {
          a: optionalNumber,
          b: optionalNumber,
        },
        {
          disable: {
            value: {},
          },
        },
      );

      const { input, findings } = read(
        disabling,
        state({ a: 1 }),
        state(false, "shared"),
        supply({ b: 3 }),
      );

      expect(input).toEqual({ a: 1 });

      expect(findings).toEqual([]);
    });
  });

  describe("given an object that is not plain", () => {
    class Stated {
      readonly a = 1;
    }

    const nested = declareObject({
      record: declareRecord(
        string(),
        declareReference(() => defaulted),
        {
          optional: {
            value: {},
          },
        },
      ),
      list,
    });

    const managed = declare(any(), {
      merge: { kind: "list" },
    });

    const disabled = declareObject(
      {
        a: optionalNumber,
      },
      {
        disable: {
          value: {},
        },
      },
    );

    test.for([
      ["an instance as an object", defaulted, new Stated(), "Stated"],
      ["an array as an object", defaulted, [], "Array"],
      ["a module as an object", defaulted, helpers, "another object"],
      ["an instance as one to disable", disabled, new Stated(), "Stated"],
      [
        "a map as a record",
        repositories.entries.repositories,
        new Map(),
        "Map",
      ],
      ["an array as a record", repositories.entries.repositories, [], "Array"],
      ["a map as a list adjustment", list, new Map(), "Map"],
      ["a date as an author's own list", managed, new Date(0), "Date"],
    ] as const)("refuses %s", ([, declaration, value, received]) => {
      const reason = `is invalid: Invalid type: Expected a plain object but received ${received}`;

      expect(refuse(declaration, state(value)).findings).toMatchObject([
        {
          kind: "invalid",
          source: "tool.config.ts",
          option: [],
          reason,
        },
      ]);

      expect(
        refuse(declaration, state(value), supply({})).findings,
      ).toMatchObject([
        {
          kind: "invalid",
          source: "tool.config.ts",
          reason,
        },
      ]);
    });

    test("names each at its depth, or warns when overridden", () => {
      const value = {
        record: { x: new Stated() },
        list: new Map(),
      };

      expect(
        refuse(nested, supply({ list: "a" }), state(value)).findings,
      ).toMatchObject([{ source: "tool.config.ts", option: ["record", "x"] }]);

      const { findings, value: resolved } = read(
        nested,
        state({
          record: {
            x: { a: 2 },
          },
          list: "a",
        }),
        supply(value),
      );

      expect(resolved).toEqual({
        record: {
          x: { a: 2, b: [] },
        },
        list: ["a"],
      });

      expect(findings).toMatchObject([
        {
          kind: "overridden",
          source: "preset",
          option: ["record", "x"],
        },
        {
          kind: "overridden",
          source: "preset",
          option: ["list"],
        },
      ]);
    });

    test("combines those of another realm or without a prototype", () => {
      const { value } = read(
        defaulted,
        state(runInNewContext("({ a: 2 })")),
        supply(Object.assign(Object.create(null), { b: [3] })),
      );

      expect(value).toEqual({ a: 2, b: [3] });
    });

    test("leaves to its own schema a value replaced whole", () => {
      const value = new Stated();

      expect(read(declare(any()), state(value)).value).toBe(value);
    });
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

describe("the reading of an entry", () => {
  const directory = declare(string(), {
    formerNames: ["dir"],
    optional: {
      explain: "the tool's directory",
      compute({ tool }: { readonly tool: string }) {
        return `dist/${tool}`;
      },
    },
  });

  const target = declareObject({
    directory,
    entries: list,
    level: declare(number(), {
      schema({ highest }: { readonly highest: number }) {
        return pipe(number(), maxValue(highest));
      },
      optional: { value: 0 },
    }),
    size: defaulted,
  });

  const build = declareObject(
    {
      tool: declare(string()),
      targets: declareRecord(
        string(),
        declareReference(() => target),
        {
          optional: {
            value: {},
          },
        },
      ),
    },
    {
      optional: {
        value: { tool: "declared" },
      },
      assert() {
        throw new Error("The whole was checked");
      },
    },
  );

  function readBuild(...sources: readonly OptionSource[]) {
    const findings: Finding[] = [];

    const reading = readOptions(declareObject({ build }), {
      owner: { name: "@host/tool", version: "5.2.0" },
      path: ["root"],
      sources,
      report(finding) {
        findings.push(finding);
      },
    }).entry("build");

    return { reading, findings };
  }

  function stateTarget(value: unknown): OptionSource {
    return state({
      build: {
        tool: "stated",
        targets: { "a.b": value },
      },
    });
  }

  test("resolves with a context of its own, at any depth", () => {
    const { reading } = readBuild(stateTarget({}));

    const nested = reading.entry("targets").entry("a.b").entry("directory");

    expectTypeOf(nested.resolve)
      .parameter(0)
      .toEqualTypeOf<{ readonly tool: string }>();

    expectTypeOf(nested.input).toEqualTypeOf<string | undefined>();

    expect(reading.entry("tool").resolve(undefined)).toBe("stated");
    expect(nested.resolve({ tool: "x" })).toBe("dist/x");
  });

  test("reads what the sources state under a former name", () => {
    const { reading } = readBuild(stateTarget({ dir: "out" }));

    const {
      input,
      origin,
    } = reading.entry("targets").entry("a.b").entry("directory");

    expect(input).toBe("out");

    expect(origin([])).toEqual({
      kind: "statement",
      source: "tool.config.ts",
    });
  });

  test("lays its own default under default sources, not statements", () => {
    function resolveSize(...sources: readonly OptionSource[]) {
      return readBuild(...sources)
        .reading.entry("targets")
        .entry("a.b")
        .entry("size")
        .resolve(undefined);
    }

    const supplied = supply({
      build: {
        targets: {
          "a.b": {
            size: { a: 2 },
          },
        },
      },
    });

    expect(resolveSize(stateTarget({}), supplied)).toEqual({ a: 2, b: [1] });

    expect(
      resolveSize(
        stateTarget({
          size: {},
        }),
        supplied,
      ),
    ).toEqual({
      a: 2,
      b: [],
    });
  });

  test("names the option and source of what it refuses", () => {
    const { reading } = readBuild(
      stateTarget({}),
      supply({
        build: {
          targets: {
            "a.b": { level: 5 },
          },
        },
      }),
    );

    const level = reading.entry("targets").entry("a.b").entry("level");

    expect(level.resolve({ highest: 9 })).toBe(5);

    expect(
      catchRefusal(() => level.resolve({ highest: 3 })).findings,
    ).toMatchObject([
      {
        source: "preset",
        option: ["root", "build", "targets", "a.b", "level"],
      },
    ]);
  });

  test("warns once, whichever reading resolves it", () => {
    const { reading, findings } = readBuild(
      stateTarget({
        entries: { exclude: "x" },
      }),
    );

    const member = reading.entry("targets").entry("a.b");

    member.resolve({ tool: "x", highest: 1 });
    member.entry("entries").resolve(undefined);
    reading.entry("targets").entry("a.b").entry("entries").resolve(undefined);

    expect(findings).toMatchObject([
      {
        kind: "unmatched",
        source: "tool.config.ts",
        option: ["root", "build", "targets", "a.b", "entries"],
      },
    ]);
  });

  test("resolves without the options above it when no source sets it", () => {
    const { reading } = readBuild(state({}));
    const tool = reading.entry("tool");

    expect(tool.input).toBeUndefined();
    expect(tool.origin([])).toEqual({ kind: "declaration" });

    expect(catchRefusal(() => tool.resolve(undefined)).findings).toMatchObject([
      { source: "tool.config.ts", option: ["root", "build", "tool"] },
    ]);

    expect(
      reading
        .entry("targets")
        .entry("absent")
        .entry("directory")
        .resolve({ tool: "x" }),
    ).toBe("dist/x");
  });

  test("is refused for an entry the object does not declare", () => {
    const { reading } = readBuild(state({}));

    expect(() => {
      // @ts-expect-error -- the object declares no such entry
      reading.entry("tol");
    }).toThrow("root.build.tol is no declared option");
  });
});

describe("OptionsError", () => {
  class ToolError extends OptionsError {}

  test("is told from the classes a tool derives from it", () => {
    expect(new OptionsError("options", [])).not.toBeInstanceOf(ToolError);
  });

  test("holds an instance of a derived class under any name", () => {
    const error = new ToolError("options", []);

    Object.defineProperty(error, "name", { value: "ToolError" });

    expect(error).toBeInstanceOf(ToolError);
    expect(error).toBeInstanceOf(OptionsError);
  });
});

describe("the words of a message", () => {
  test("are those nexus uses for a path and a default", () => {
    expect(renderOptionPath(["build", "tool"])).toBe("build.tool");
    expect(describeDefault({ value: ["a", "b"] })).toBe("`a`, `b`");

    expect(describeDefault({ explain: "computed", compute: () => 1 })).toBe(
      "computed",
    );
  });
});
