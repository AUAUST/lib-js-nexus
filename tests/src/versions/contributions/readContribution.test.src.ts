import {
  array,
  literal,
  map,
  number,
  object,
  optional,
  pipe,
  set,
  string,
  transform,
  tuple,
  union,
  type GenericSchema,
} from "valibot";
import { describe, expect, test } from "vitest";

import { createForm } from "#tests/helpers/createForm.ts";
import { createSkillContract } from "#tests/helpers/createSkillContract.ts";
import { readContribution } from "#versions/contributions";
import { resolveForm } from "#versions/forms";

const skillContract = createSkillContract();

const contributor = {
  name: "@guest/skills",
  package: { name: "@guest/skills", version: "1.4.0" },
};

const planning = { title: "planning", visibility: "public" };

function read(contribution: unknown) {
  return readContribution(skillContract, contributor, contribution);
}

function createEntryReader(schema: GenericSchema) {
  const contract = {
    ...skillContract,
    current: resolveForm(schema),
    former: [],
    version: "1.0",
  };

  return (entry: unknown, essential: readonly string[] = []) => {
    return readContribution<unknown>(contract, contributor, {
      version: "1.1",
      essential,
      entries: [entry],
    });
  };
}

describe("readContribution", () => {
  test("reads a contribution stating no version as the first, through each upgrade", () => {
    const { entries, findings } = read([{ name: "planning" }]);

    expect(entries).toStrictEqual([planning]);

    expect(findings).toMatchObject([
      {
        kind: "upgraded",
        severity: "notice",
        written: "1.0",
      },
    ]);
  });

  test("starts from the version stated", () => {
    expect(
      read({ version: "2.0", entries: [{ title: "planning" }] }).entries,
    ).toStrictEqual([planning]);
  });

  test("finds nothing in a contribution of its own version", () => {
    expect(read({ version: "3.1", entries: [planning] })).toStrictEqual({
      entries: [planning],
      positions: [0],
      findings: [],
    });
  });

  test("names once each field a newer contribution adds, and reads the rest", () => {
    const { entries, findings } = read({
      version: "3.2",
      entries: [
        { ...planning, color: "red" },
        { ...planning, color: "blue" },
      ],
    });

    expect(entries).toStrictEqual([planning, planning]);
    expect(findings).toHaveLength(1);

    expect(findings[0]).toMatchObject({
      kind: "unknown",
      severity: "warning",
      update: "@host/tool",
      message: "@guest/skills 1.4.0 contributes to `skills` of @host/tool 5.2.0, written for its version 3.2 and read at 3.1: the field `color` is unknown and ignored. Update @host/tool.",
    });
  });

  test("blames the contributor for an unknown field of a version its reader knows", () => {
    expect(
      read({ version: "3.1", entries: [{ ...planning, titel: "x" }] }).findings,
    ).toMatchObject([{ kind: "unknown", update: "@guest/skills" }]);
  });

  test("refuses only the entry holding a value it cannot read", () => {
    const { entries, findings } = read({
      version: "3.2",
      entries: [{ ...planning, visibility: ["team"] }, planning],
    });

    expect(entries).toStrictEqual([planning]);

    expect(findings).toMatchObject([
      {
        kind: "unreadable",
        severity: "refusal",
        update: "@host/tool",
      },
    ]);
  });

  test("stops an upgrade lacking a fact, naming it and where to state it", () => {
    const { entries, findings } = read([{ name: "secret" }]);

    expect(entries).toStrictEqual([]);
    expect(findings).toMatchObject([{ kind: "stopped" }]);
    expect(findings[0]?.reason).toContain('the visibility of "secret"');
    expect(findings[0]?.reason).toContain("`skills.secret.visibility`");
  });

  test("names beside a refusal the unknown fields of its entry", () => {
    expect(
      read({
        version: "2.0",
        entries: [{ title: "secret", visiblity: "private" }],
      }).findings,
    ).toMatchObject([
      { kind: "stopped" },
      { kind: "unknown", update: "@guest/skills" },
    ]);
  });

  test("refuses whole a contribution whose refused entry holds an unknown essential field", () => {
    const { entries, findings } = read({
      version: "2.0",
      essential: ["color"],
      entries: [{ title: "secret", color: "red" }, { title: "planning" }],
    });

    expect(entries).toStrictEqual([]);

    expect(findings).toMatchObject([
      { kind: "essential", update: "@guest/skills" },
    ]);
  });

  test("refuses whole a contribution whose essential field an upgrade loses", () => {
    const lossy = {
      ...skillContract,
      former: [
        {
          ...createForm("name", "color"),
          upgrade: ({ name, color }: Record<"name" | "color", string>) => {
            return {
              value: { title: name, color },
            };
          },
        },
        ...(skillContract.former ?? []).slice(1),
      ],
    };

    const { entries, findings } = readContribution(lossy, contributor, {
      essential: ["color"],
      entries: [{ name: "planning", color: "red" }],
    });

    expect(entries).toStrictEqual([]);

    expect(findings).toMatchObject([
      {
        kind: "essential",
        severity: "refusal",
        update: "@host/tool",
      },
    ]);
  });

  test.for([
    [
      "a newer breaking version",
      {
        version: "4.0",
        entries: [planning],
      },
      "newer",
      "@host/tool",
    ],
    [
      "an unknown essential field",
      {
        version: "3.2",
        essential: ["color.dark"],
        entries: [
          {
            ...planning,
            color: {},
          },
        ],
      },
      "essential",
      "@host/tool",
    ],
    [
      "a wrapper of a newer format",
      {
        format: "2.0",
        items: [],
      },
      "format",
      "@host/tool",
    ],
    [
      "a version that is no text",
      {
        version: 2,
        entries: [],
      },
      "malformed",
      "@guest/skills",
    ],
    [
      "no list of entries",
      {
        version: "3.1",
      },
      "malformed",
      "@guest/skills",
    ],
  ] as const)("refuses %s whole", ([, contribution, kind, update]) => {
    const { entries, findings } = read(contribution);

    expect(entries).toStrictEqual([]);

    expect(findings).toMatchObject([
      {
        kind,
        severity: "refusal",
        update,
      },
    ]);
  });

  describe("given an object that is not plain", () => {
    class Skill {
      readonly title = "planning";
      readonly box: unknown;

      constructor(box?: unknown) {
        this.box = box;
      }

      get visibility() {
        return this.title === "planning" ? "public" : "private";
      }
    }

    class Hidden {
      readonly #x = 1;

      read() {
        return this.#x;
      }
    }

    const readEntry = createEntryReader(
      object({
        title: optional(string()),
        visibility: optional(string(), "private"),
        owner: optional(object({ x: number() }), { x: 0 }),
        box: optional(
          union([
            map(string(), object({ x: number() })),
            set(object({ x: number() })),
            object({ x: optional(number()) }),
          ]),
        ),
      }),
    );

    test.for([
      ["an instance", new Skill({ x: 1, y: 2 }), "the field `box.y`"],
      ["an instance in it", { box: new Skill() }, "the field `box.title`"],
      ["a map's entry", { box: new Map([["a", { x: 1, y: 2 }]]) }, "`box`"],
      ["a set's item", { box: new Set([{ x: 1, y: 2 }]) }, "`box`"],
      ["a list", { box: [1] }, "`box`"],
      ["a date", { box: new Date(0) }, "`box`"],
      ["an instance showing nothing", { box: new Hidden() }, "`box`"],
      ["a whole map", new Map([["title", "a"]]), "what an entry holds"],
      [
        "a map a default replaces",
        new Map([["visibility", "public"]]),
        "what an entry holds",
      ],
      [
        "a map a default replaces in depth",
        new Map([["owner", { x: 1 }]]),
        "what an entry holds",
      ],
      ["a set a default replaces", new Set(["owner"]), "what an entry holds"],
    ] as const)("names what is left out of %s", ([, entry, named]) => {
      const { entries, findings } = readEntry(entry);

      expect(entries).toHaveLength(1);

      expect(findings).toMatchObject([
        {
          kind: "unknown",
          reason: expect.stringContaining(`${named} is unknown and ignored`),
        },
      ]);
    });

    test.for([
      ["an instance whose fields are all read", new Skill({ x: 1 })],
      ["a map read whole", { box: new Map([["a", { x: 1 }]]) }],
      ["a map a default equals", new Map([["owner", { x: 0 }]])],
      ["an empty map", new Map()],
      ["an empty list", { box: [] }],
    ] as const)("finds nothing in %s", ([, entry]) => {
      const { entries, findings } = readEntry(entry);

      expect(entries).toHaveLength(1);

      expect(findings).toEqual([]);
    });

    test("refuses one that may hold an essential field unread", () => {
      const {
        entries,
        findings,
      } = readEntry(new Map([["title", "a"]]), ["title"]);

      expect(entries).toEqual([]);

      expect(findings).toMatchObject([{ kind: "essential" }]);
    });
  });

  describe("given a list its schema may shorten", () => {
    const pair = tuple([object({ x: optional(number()) })]);

    const readEntry = createEntryReader(
      object({
        pair: optional(pair),
        pairs: optional(array(pair)),
        held: optional(union([map(string(), pair), set(pair)])),
        names: optional(
          pipe(
            array(string()),
            transform((names) => {
              return [...new Set(names)];
            }),
          ),
        ),
      }),
    );

    test.for([
      ["pair", { pair: [{ x: 1 }, { x: 2 }] }],
      ["pairs", { pairs: [[{ x: 1 }], [{ x: 1 }, { x: 2 }]] }],
      ["held", { held: new Map([["a", [{ x: 1 }, { x: 2 }]]]) }],
      ["held", { held: new Set([[{ x: 1 }, { x: 2 }]]) }],
      ["names", { names: ["a", "b", "a"] }],
    ] as const)(
      "names `%s` losing items of %o, or refuses it",
      ([field, entry]) => {
        const { entries, findings } = readEntry(entry);

        expect(entries).toHaveLength(1);

        expect(findings).toMatchObject([
          {
            kind: "unknown",
            reason: expect.stringContaining(
              `the field \`${field}\` is unknown and ignored`,
            ),
          },
        ]);

        for (const essential of [field, `${field}.1`]) {
          expect(readEntry(entry, [essential])).toMatchObject({
            entries: [],
            findings: [{ kind: "essential" }],
          });
        }
      },
    );

    test.for([
      ["loses part of an item", [{ x: 1, y: 2 }], 1],
      [
        "loses part of one another keeps",
        [
          { x: 1, y: 2 },
          { x: 2, y: 3 },
        ],
        1,
      ],
      ["keeps every item", [{ x: 1 }, 2], 0],
      ["turns its items into another kind", [[1]], 0],
    ] as const)(
      "names a list given more items when it %s",
      ([, items, count]) => {
        const reading = resolveForm(
          pipe(
            array(
              union([
                object({ x: literal(1) }),
                object({ x: number(), y: number() }),
                number(),
                pipe(
                  tuple([number()]),
                  transform(([item]) => item),
                ),
              ]),
            ),
            transform((read) => {
              return [0, ...read, 0];
            }),
          ),
        ).read(items);

        expect(reading.unknown).toHaveLength(count);
      },
    );

    test("names only what its items lose when it keeps them all", () => {
      expect(
        readEntry({ pair: [{ x: 1, y: 2 }], names: ["a", "b"] }).findings,
      ).toMatchObject([
        {
          kind: "unknown",
          reason: expect.stringContaining("the field `pair.y`"),
        },
      ]);
    });
  });

  test("refuses a version whose upgrade its owner dropped", () => {
    const { findings } = readContribution(
      { ...skillContract, former: skillContract.former?.slice(1) },
      contributor,
      [{ name: "planning" }],
    );

    expect(findings).toMatchObject([
      { kind: "dropped", update: "@guest/skills" },
    ]);
  });

  test("reads a wrapper a later nexus extended, naming what it added", () => {
    const { entries, findings } = read({
      format: "1.1",
      version: "3.1",
      channel: "beta",
      entries: [planning],
    });

    expect(entries).toStrictEqual([planning]);
    expect(findings).toMatchObject([{ kind: "unknown", update: "@host/tool" }]);
  });

  test("keeps a finding's key across releases of both packages", () => {
    const contribution = { version: "4.0", entries: [] };

    const later = readContribution(
      {
        ...skillContract,
        version: "3.4",
        owner: { name: "@host/tool", version: "5.9.0" },
      },
      {
        name: "@guest/skills",
        package: { name: "@guest/skills", version: "1.5.0" },
      },
      contribution,
    );

    expect(later.findings[0]?.key).toBe(read(contribution).findings[0]?.key);
  });

  test("throws on a contract stating a version its former forms exceed", () => {
    expect(() => {
      return readContribution(
        { ...skillContract, version: "2.0" },
        contributor,
        [],
      );
    }).toThrow(TypeError);
  });
});
