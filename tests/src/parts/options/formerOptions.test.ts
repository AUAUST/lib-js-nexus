import {
  array,
  check,
  date,
  exactOptional,
  integer,
  maxLength,
  number,
  object,
  picklist,
  pipe,
  strictObject,
  string,
  transform,
  tuple,
} from "valibot";
import { describe, expect, test } from "vitest";

import {
  checkSamples,
  declare,
  declareObject,
  declareRecord,
  declareReference,
  OptionsError,
  readOptions,
  type Declaration,
  type Finding,
  type FormerForm,
  type OptionSource,
} from "@auaust/nexus/options";

function state(value: unknown): OptionSource {
  return {
    name: "tool.config.ts",
    kind: "statement",
    value,
  };
}

function supply(value: unknown): OptionSource {
  return {
    name: "preset",
    kind: "default",
    value,
  };
}

function read(
  declaration: Declaration<unknown, unknown, unknown>,
  ...sources: readonly OptionSource[]
): { readonly input: unknown; readonly findings: readonly Finding[] } {
  const findings: Finding[] = [];

  function report(finding: Finding): void {
    findings.push(finding);
  }

  try {
    const { input } = readOptions(declaration, {
      owner: { name: "@host/tool", version: "5.2.0" },
      sources,
      report,
    });

    return { input, findings };
  } catch (error) {
    if (!(error instanceof OptionsError)) {
      throw error;
    }

    expect(error.message).toContain("@host/tool 5.2.0");

    return { input: "refused", findings: [...error.findings, ...findings] };
  }
}

const unstatedVisibility: FormerForm<{ readonly repository: string }> = {
  schema: object({ repository: string() }),
  upgrade({ repository }, path) {
    return repository.startsWith("open/")
      ? {
          value: { repository, visibility: "public" },
        }
      : {
          lacks: {
            fact: `the visibility of "${String(path.at(-1))}"`,
            statedIn: [...path, "visibility"].join("."),
          },
        };
  },
};

const repository = declareObject(
  {
    repository: declare(string()),
    visibility: declare(picklist(["public", "private"])),
  },
  {
    disable: {
      value: {},
    },
    former: [unstatedVisibility],
  },
);

const options = declareObject({
  repositories: declareRecord(string(), repository, {
    formerNames: ["repos"],
    optional: {
      value: {},
    },
  }),
});

function stateEntry(entry: unknown) {
  return state({
    repositories: { a: entry },
  });
}

describe("a value in a former form", () => {
  test("is merged as written when other sources give what it lacks", () => {
    const { input, findings } = read(
      options,
      stateEntry({ repository: "o/a" }),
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

  test("is upgraded with a misspelled field, which is reported", () => {
    const { input, findings } = read(
      options,
      stateEntry({ repository: "open/a", visiblity: "private" }),
    );

    expect(input).toEqual({
      repositories: {
        a: { repository: "open/a", visibility: "public" },
      },
    });

    expect(findings).toMatchObject([
      {
        kind: "upgraded",
        severity: "notice",
        option: ["repositories", "a"],
      },
      {
        kind: "unknown",
        severity: "warning",
        option: ["repositories", "a", "visiblity"],
        message: expect.stringContaining('did you mean "visibility"?'),
      },
    ]);
  });

  test("is not mistaken for a current one holding an invalid value", () => {
    const {
      findings,
    } = read(options, stateEntry({ repository: "open/a", visibility: "opne" }));

    expect(findings).toMatchObject([
      { kind: "invalid", option: ["repositories", "a", "visibility"] },
    ]);
  });

  test.each([
    undefined,
    {
      value: {},
    },
  ])(
    "is not mistaken for a current one refused as a whole, disabled by %o",
    (disable) => {
      const range = declare(
        pipe(
          strictObject({ from: number(), to: exactOptional(number()) }),
          check(({ from, to }) => {
            return to !== undefined && to > from;
          }, "ends early"),
        ),
        {
          optional: {
            value: { from: 0, to: 1 },
          },
          ...(disable === undefined ? {} : { disable }),
          former: [
            {
              schema: object({ from: number() }),
              upgrade({ from }: { readonly from: number }) {
                return {
                  value: { from, to: from + 1 },
                };
              },
            },
          ],
        },
      );

      expect(read(range, state({ from: 5, to: 1 }))).toMatchObject({
        input: "refused",
        findings: [{ kind: "invalid" }],
      });

      expect(read(range, state({ from: 5, too: 1 }))).toMatchObject({
        input: { from: 5, to: 6 },
        findings: [{ kind: "upgraded" }, { kind: "unknown", option: ["too"] }],
      });
    },
  );

  test("is refused with the fact its upgrade lacks, named by its path", () => {
    const { input, findings } = read(options, stateEntry({ repository: "a" }));

    expect(input).toBe("refused");

    expect(findings).toMatchObject([
      {
        kind: "stopped",
        severity: "refusal",
        source: "tool.config.ts",
        option: ["repositories", "a"],
        reason: expect.stringContaining("`repositories.a.visibility`"),
      },
    ]);
  });

  test("is upgraded alone beside current ones", () => {
    const { input, findings } = read(
      options,
      state({
        repositories: {
          a: { repository: "open/a" },
          b: { repository: "open/b", visibility: "private" },
          c: false,
        },
      }),
    );

    expect(input).toEqual({
      repositories: {
        a: { repository: "open/a", visibility: "public" },
        b: { repository: "open/b", visibility: "private" },
        c: false,
      },
    });

    expect(findings.map(({ option }) => option)).toEqual([
      ["repositories", "a"],
    ]);
  });

  test("warns only when a higher source hides the one it cannot upgrade", () => {
    const { input, findings } = read(
      options,
      stateEntry(false),
      supply({
        repositories: {
          a: { repository: "a" },
        },
      }),
    );

    expect(input).toEqual({
      repositories: { a: false },
    });

    expect(findings).toMatchObject([{ kind: "overridden", source: "preset" }]);
  });

  test("hides nothing below it when its refused upgrade is overridden", () => {
    const named = declareObject(
      {
        a: declare(number()),
        b: declare(number()),
      },
      {
        former: [
          {
            schema: string(),
            upgrade() {
              return {
                lacks: { fact: "its numbers", statedIn: "tool" },
              };
            },
          },
        ],
      },
    );

    const { input, findings } = read(named, state({ a: 1 }), supply("text"), {
      ...supply({ b: 3 }),
      name: "base",
    });

    expect(input).toEqual({ a: 1, b: 3 });

    expect(findings).toMatchObject([{ kind: "overridden", source: "preset" }]);
  });

  test("is refused, blaming the tool, when its upgrade fails", () => {
    const upgrades: readonly FormerForm["upgrade"][] = [
      () => {
        throw new Error("no such unit");
      },
      () => {
        return { value: "still text" };
      },
    ];

    for (const upgrade of upgrades) {
      const timeout = declare(number(), {
        former: [{ schema: string(), upgrade }],
      });

      const { findings } = read(
        declareObject({ timeout, retries: declare(number()) }),
        state({ timeout: "5s", retries: "x" }),
      );

      expect(findings).toMatchObject([
        {
          kind: "misupgraded",
          option: ["timeout"],
          reason: expect.stringContaining("@host/tool 5.2.0"),
        },
        {
          kind: "invalid",
          option: ["retries"],
        },
      ]);
    }
  });

  test("is found in a loose object by the key it no longer knows", () => {
    const loose = declareObject(
      {
        reviewing: declare(string(), {
          optional: { value: "none" },
        }),
      },
      {
        loose: true,
        former: [
          {
            schema: object({ merging: string() }),
            upgrade: ({ merging }: { merging: string }) => {
              return {
                value: { reviewing: merging },
              };
            },
          },
        ],
      },
    );

    expect(read(loose, state({ merging: "opus" })).input).toEqual({
      reviewing: "opus",
    });
  });

  test("may be an object that is not plain, unless read as a plain one", () => {
    class Timed {
      readonly time = 5;
    }

    const schedule = declareObject(
      {
        at: declare(number()),
      },
      {
        former: [
          {
            schema: object({ time: exactOptional(number()) }),
            upgrade({ time = 0 }: { readonly time?: number }) {
              return {
                value: { at: time },
              };
            },
          },
          {
            schema: date(),
            upgrade(written: Date) {
              return {
                value: { at: written.getTime() },
              };
            },
          },
        ],
      },
    );

    expect(read(schedule, state(new Date(5))).input).toEqual({ at: 5 });

    for (const [value, received] of [
      [new Map([["at", 5]]), "Map"],
      [[], "Array"],
      [new Timed(), "Timed"],
    ] as const) {
      expect(read(schedule, state(value))).toMatchObject({
        input: "refused",
        findings: [
          {
            kind: "invalid",
            reason: expect.stringContaining(`received ${received}`),
          },
        ],
      });
    }
  });

  test("names what its schema leaves out of an object that is not plain", () => {
    class Box {
      readonly x = 1;
      readonly extra = 2;
    }

    const boxed = declareObject(
      {
        size: declare(number()),
        at: declare(number()),
      },
      {
        former: [
          {
            schema: object({
              box: object({
                x: exactOptional(number()),
                since: exactOptional(date(), new Date(0)),
              }),
              top: number(),
            }),
            upgrade({
              box: { x = 0 },
              top,
            }: {
              readonly box: { readonly x?: number };
              readonly top: number;
            }) {
              return {
                value: { size: x, at: top },
              };
            },
          },
        ],
      },
    );

    for (const [box, option, size] of [
      [new Map([["x", 1]]), ["box"], 0],
      [new Map([["since", new Date(1)]]), ["box"], 0],
      [[1], ["box"], 0],
      [new Box(), ["box", "extra"], 1],
    ] as const) {
      expect(read(boxed, state({ box, top: 2 }))).toMatchObject({
        input: { size, at: 2 },
        findings: [{ kind: "upgraded" }, { kind: "unknown", option }],
      });
    }
  });

  test("may be a list of what is now an object", () => {
    const sized = declareObject(
      {
        size: declare(number()),
      },
      {
        former: [
          {
            schema: array(string()),
            upgrade(names: readonly string[]) {
              return {
                value: { size: names.length },
              };
            },
          },
        ],
      },
    );

    expect(read(sized, state(["a", "b"]))).toMatchObject({
      input: { size: 2 },
      findings: [{ kind: "upgraded" }],
    });
  });

  test("is upgraded, naming a list its schema adds to that loses a part", () => {
    const counted = declareObject(
      {
        items: declare(number()),
      },
      {
        former: [
          {
            schema: object({
              items: pipe(
                array(object({ x: number() })),
                transform((items) => {
                  return [...items, { x: 0, y: 0 }];
                }),
              ),
            }),
            upgrade({ items }: { readonly items: readonly unknown[] }) {
              return {
                value: { items: items.length },
              };
            },
          },
        ],
      },
    );

    expect(read(counted, state({ items: [{ x: 1, y: 2 }] }))).toMatchObject({
      input: { items: 2 },
      findings: [{ kind: "upgraded" }, { kind: "unknown", option: ["items"] }],
    });
  });

  describe("holding a list its schema shortens", () => {
    const former = {
      schema: object({ range: tuple([number()]) }),
      upgrade({ range: [from] }: { readonly range: readonly [number] }) {
        return {
          value: { range: from },
        };
      },
    };

    test("is upgraded, naming the list, whatever type replaces it", () => {
      const renamed = declareObject(
        {
          from: declare(number()),
        },
        {
          former: [
            {
              schema: former.schema,
              upgrade({
                range: [from],
              }: {
                readonly range: readonly [number];
              }) {
                return {
                  value: { from },
                };
              },
            },
          ],
        },
      );

      const retyped = declareObject(
        { range: declare(number()) },
        { former: [former] },
      );

      const whole = declare(number(), {
        former: [
          {
            schema: tuple([number()]),
            upgrade([from]: readonly [number]) {
              return { value: from };
            },
          },
        ],
      });

      for (const [declaration, value, input, option] of [
        [renamed, { range: [1, 9] }, { from: 1 }, ["range"]],
        [retyped, { range: [1, 9] }, { range: 1 }, ["range"]],
        [whole, [1, 9], 1, []],
      ] as const) {
        expect(read(declaration, state(value))).toMatchObject({
          input,
          findings: [{ kind: "upgraded" }, { kind: "unknown", option }],
        });
      }
    });

    test("is not mistaken for a current one refused for what it drops", () => {
      const pair = declare(tuple([string(), number()]), {
        former: [
          {
            schema: tuple([string()]),
            upgrade([name]: readonly [string]) {
              return {
                value: [name, 0] as [string, number],
              };
            },
          },
        ],
      });

      const short = declare(pipe(array(string()), maxLength(1)), {
        former: [
          {
            schema: tuple([string()]),
            upgrade: ([name]: readonly [string]) => {
              return { value: [name] };
            },
          },
        ],
      });

      for (const [declaration, value, option] of [
        [pair, ["a", "b"], ["1"]],
        [short, ["a", "b"], []],
      ] as const) {
        expect(read(declaration, state(value))).toMatchObject({
          input: "refused",
          findings: [{ kind: "invalid", option }],
        });
      }
    });
  });

  test("is read whether its members are in their former form or not", () => {
    const owned = declareObject(
      {
        owner: declare(string()),
        main: declareReference(() => repository),
      },
      {
        former: [
          {
            schema: object({
              org: string(),
              main: object({ repository: string(), visibility: string() }),
            }),
            upgrade: ({ org, main }: { org: string; main: unknown }) => {
              return {
                value: { owner: org, main },
              };
            },
          },
        ],
      },
    );

    const main = { repository: "open/a", visibility: "public" };

    for (const written of [main, { repository: "open/a" }]) {
      expect(read(owned, state({ org: "o", main: written })).input).toEqual({
        owner: "o",
        main,
      });
    }

    const { findings } = read(
      owned,
      state({
        org: "o",
        main: { repository: "open/a", visiblity: "private" },
      }),
    );

    expect(findings).toContainEqual(
      expect.objectContaining({
        kind: "unknown",
        option: ["main", "visiblity"],
      }),
    );
  });
});

describe("a former name", () => {
  test("is read as the current one, with a notice", () => {
    const entry = { repository: "o/a", visibility: "public" };

    const { input, findings } = read(
      options,
      state({
        repos: { a: entry },
      }),
    );

    expect(input).toEqual({
      repositories: { a: entry },
    });

    expect(findings).toMatchObject([
      {
        kind: "renamed",
        severity: "notice",
        source: "tool.config.ts",
        former: "repos",
        current: "repositories",
        option: ["repositories"],
      },
    ]);
  });

  test("is read beside the current one left undefined", () => {
    const { input } = read(
      options,
      state({
        repos: { a: false },
        repositories: undefined,
      }),
    );

    expect(input).toEqual({
      repositories: { a: false },
    });
  });

  test("is refused beside the current one in one source, not in two", () => {
    const refused = read(
      options,
      state({
        repos: {},
        repositories: {},
      }),
    );

    expect(refused.findings).toMatchObject([
      { kind: "invalid", option: ["repositories"] },
    ]);

    expect(
      read(
        options,
        state({
          repositories: {},
        }),
        supply({
          repos: {},
        }),
      ).input,
    ).toEqual({
      repositories: {},
    });
  });

  test("is refused at declaration when two options claim it", () => {
    const size = declare(number(), { formerNames: ["width"] });

    expect(() => declareObject({ size, width: declare(number()) })).toThrow(
      '"width" is the name of option "width" and a former name of option "size"',
    );
  });
});

describe("checkSamples", () => {
  test("passes samples read whole or stopped for a fact", () => {
    expect(
      checkSamples(repository, [{ repository: "open/a" }, { repository: "a" }]),
    ).toEqual([]);
  });

  test("names each form left unsampled or hiding what it does not know", () => {
    const strict = declareObject(
      {
        size: declare(pipe(number(), integer())),
      },
      {
        former: [
          {
            schema: object({ length: number() }),
            upgrade: ({ length }: { length: number }) => {
              return {
                value: { width: length },
              };
            },
          },
          {
            schema: strictObject({ width: number() }),
            upgrade: ({ width }: { width: number }) => {
              return {
                value: { size: width },
              };
            },
          },
        ],
      },
    );

    expect(checkSamples(strict, [{ width: 1 }])).toEqual([
      "former form 1 has no sample read as it",
      expect.stringContaining("former form 2 does not name a field unknown"),
    ]);

    expect(checkSamples(strict, [{ length: 1.5 }])).toEqual([
      "former form 2 has no sample read as it",
      expect.stringContaining("sample 1: options is written in a former form"),
    ]);
  });
});
