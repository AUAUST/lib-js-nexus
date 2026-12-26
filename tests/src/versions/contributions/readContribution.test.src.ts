import { describe, expect, test } from "vitest";

import { createForm } from "#tests/helpers/createForm.ts";
import { createSkillContract } from "#tests/helpers/createSkillContract.ts";
import { readContribution } from "#versions/contributions";

const skillContract = createSkillContract();

const contributor = {
  name: "@guest/skills",
  package: { name: "@guest/skills", version: "1.4.0" },
};

const planning = { title: "planning", visibility: "public" };

function read(contribution: unknown) {
  return readContribution(skillContract, contributor, contribution);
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
