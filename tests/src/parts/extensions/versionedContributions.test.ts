import {
  checkAsync,
  looseObject,
  object,
  optional,
  pipeAsync,
  strictObject,
  string,
} from "valibot";
import { describe, expect, test } from "vitest";

import { checkSamples, type ExtensionShape } from "@auaust/nexus/extensions";

import { collectSkills } from "#tests/helpers/collectSkills.ts";
import { listGuestPackage } from "#tests/helpers/listGuestPackage.ts";
import type { SkillExtension } from "#tests/helpers/SkillExtension.ts";

const versionedHook = { kind: "hook", version: "2.0" } as const;

const upgradeSkill = ({ title }: { readonly title: string }) => {
  return title === "secret"
    ? {
        lacks: { fact: "its group", statedIn: "skills.secret.group" },
      }
    : {
        value: { name: title, group: "all" },
      };
};

const host = {
  name: "host",
  package: {
    name: "@host/tool",
    version: "5.2.0",
  },
  owns: {
    slots: {
      skills: {
        nameScope: "group",
        packages: { path: "agents", key: "skills" },
        version: "2.0",
        entry: object({ name: string(), group: optional(string()) }),
        former: [{ entry: object({ title: string() }), upgrade: upgradeSkill }],
      },
    },
  },
} satisfies SkillExtension;

function refusedPart(name: string): SkillExtension {
  return {
    name,
    package: {
      name: "@guest/parts",
      version: "1.0.0",
    },
    contributes: {
      skills: { version: "3.0", entries: [] },
    },
  };
}

describe("versioned contributions", () => {
  test("lists an upgrade that throws among the refusals, blaming the owner", () => {
    const skills = {
      ...host.owns.slots.skills,
      former: [
        {
          entry: object({ title: string() }),
          upgrade: () => {
            throw new Error("no such group");
          },
        },
      ],
    };

    const throwing = {
      ...host,
      owns: {
        slots: { skills },
      },
    };

    const guest = {
      name: "guest",
      contributes: {
        skills: [{ title: "former" }, { title: 4 }] as never,
      },
    };

    expect(() => collectSkills([throwing, guest])).toThrow(
      /entry 1 is refused, its upgrade failing: no such group\. Update @host\/tool\.\n.*entry 2 is refused/u,
    );
  });

  test("reach the tool in the current form, from a package or an extension", async () => {
    const listed = await listGuestPackage(host, {
      skills: [{ title: "planning" }],
    });

    const registry = collectSkills([
      host,
      listed,
      {
        name: "inline",
        contributes: {
          skills: {
            version: "2.0",
            entries: [{ name: "writing", group: "docs" }],
          },
        },
      },
    ]);

    expect(registry.registered("skills").map(({ entry }) => entry)).toEqual([
      { name: "planning", group: "all" },
      { name: "writing", group: "docs" },
    ]);

    expect(registry.findings).toMatchObject([
      {
        kind: "upgraded",
        severity: "notice",
        contributor: { name: "@guest/skills", version: "1.4.0" },
      },
    ]);
  });

  test("are refused together, naming each extension of one package", () => {
    const extensions = [host, refusedPart("parts/a"), refusedPart("parts/b")];

    expect(() => collectSkills(extensions)).toThrow(
      expect.objectContaining({
        message: [
          "Invalid extensions:",
          "parts/a of @guest/parts 1.0.0 contributes to `skills` of @host/tool 5.2.0, written for its version 3.0 and read at 2.0: it is refused, a breaking change newer than its reader. Update @host/tool.",
          "parts/b of @guest/parts 1.0.0 contributes to `skills` of @host/tool 5.2.0, written for its version 3.0 and read at 2.0: it is refused, a breaking change newer than its reader. Update @host/tool.",
        ].join("\n"),
        findings: [
          expect.objectContaining({ kind: "newer", source: "parts/a" }),
          expect.objectContaining({ kind: "newer", source: "parts/b" }),
        ],
      }),
    );

    const registry = collectSkills(extensions, {
      "parts/a": false,
      "parts/b": { skills: false },
    });

    expect(registry.registered("skills")).toEqual([]);
    expect(registry.findings).toEqual([]);
  });

  test("are chosen by the name and scope of their current form", () => {
    const registry = collectSkills(
      [
        host,
        {
          name: "former",
          contributes: {
            skills: [{ title: "planning" }, { title: "writing" }] as never,
          },
        },
      ],
      {
        former: {
          skills: { "all/planning": false },
        },
      },
    );

    expect(
      registry.registered("skills").map(({ entry }) => entry.name),
    ).toEqual(["writing"]);

    expect(registry.leftOut("skills").map(({ entry }) => entry.name)).toEqual([
      "planning",
    ]);
  });

  test("warn once of each thing nothing reads, a declaration's field included", async () => {
    const listed = await listGuestPackage(host, {
      skils: [],
      skills: {
        version: "2.0",
        entries: [
          { name: "a", color: "red" },
          { name: "b", color: "blue" },
        ],
      },
    });

    const { skills } = host.owns.slots;

    const newer = {
      ...host,
      owns: {
        slots: {
          skills: {
            ...skills,
            limit: 3,
            packages: { ...skills.packages, paths: [] },
          },
        },
      },
    };

    const { findings } = collectSkills([newer, listed]);

    expect(findings.map(({ kind, severity }) => [kind, severity])).toEqual([
      ["undeclared", "warning"],
      ["undeclared", "warning"],
      ["unread", "warning"],
      ["unknown", "warning"],
    ]);

    expect(findings.map(({ message }) => message).join()).toContain("`limit`");

    expect(findings.map(({ message }) => message).join()).toContain(
      "`packages.paths`",
    );

    expect(findings[2]?.message).toContain('"skils" in its ./agents export');
  });

  test("name the package owning the slot's contract, stated beside its opener's", () => {
    const { package: _opener, ...unpackaged } = host;

    const guide = { name: "@guide/skills", version: "2.3.0" };

    const opening = {
      ...unpackaged,
      owns: {
        slots: {
          skills: { ...host.owns.slots.skills, package: guide },
        },
      },
    };

    const newer = {
      name: "newer",
      contributes: {
        skills: {
          version: "2.1",
          entries: [{ name: "a", color: "red" }] as never,
        },
      },
    };

    const registry = collectSkills([opening, newer]);

    expect(registry.findings).toMatchObject([
      {
        kind: "unknown",
        owner: guide,
        update: "@guide/skills",
      },
    ]);

    expect(registry.findings[0]?.message).toContain("@guide/skills 2.3.0");
    expect(registry.owner("slots", "skills")).toBe(opening);

    expect(
      checkSamples(opening, "skills", [[], { version: "2.0", entries: [] }]),
    ).toEqual([]);

    expect(() => collectSkills([opening, refusedPart("part")])).toThrow(
      expect.objectContaining({
        findings: [
          expect.objectContaining({
            kind: "newer",
            owner: guide,
            update: "@guide/skills",
          }),
        ],
      }),
    );

    expect(
      collectSkills([opening, refusedPart("part")], {
        part: { skills: false },
      }).registered("skills"),
    ).toEqual([]);
  });

  test("name the package owning a contract nothing can be read by", () => {
    const opening = {
      name: "opener",
      owns: {
        slots: {
          skills: {
            package: { name: "@guide/skills", version: "2.3.0" },
            entry: pipeAsync(
              object({ name: string() }),
              checkAsync(() => {
                return true;
              }),
            ),
          },
        },
      },
    } as unknown as SkillExtension;

    const guest = {
      name: "guest",
      contributes: { skills: [{ name: "a" }] },
    };

    expect(() => collectSkills([opening, guest])).toThrow(
      "@guide/skills 2.3.0",
    );
  });

  test.each<[string, SkillExtension["owns"]]>([
    [
      "a hook's functions cannot carry",
      {
        slots: {
          done: versionedHook,
        },
      },
    ],
    [
      "a package's module cannot carry",
      {
        slots: {
          loaders: {
            packages: { path: "loader" },
            version: "2.0",
          },
        },
      },
    ],
    [
      "states no `package`",
      {
        slots: {
          skills: {
            packages: { path: "agents", key: "skills" },
          },
        },
      },
    ],
    [
      "lower than its 1 former forms make it",
      {
        slots: {
          skills: { former: host.owns.slots.skills.former },
        },
      },
    ],
  ])("refuse a declaration when %s", (message, owns = {}) => {
    expect(() => collectSkills([{ name: "owner", owns }])).toThrow(message);
  });
});

describe("checkSamples", () => {
  const samples = [
    [{ title: "planning" }, { title: "secret" }],
    { version: "2.0", entries: [{ name: "planning" }] },
  ];

  test("passes when every version is read and unknown fields are named", () => {
    expect(checkSamples(host, "skills", samples)).toEqual([]);
  });

  test("fails on a schema hiding unknown fields, or refusing them", () => {
    for (const entry of [
      looseObject({ name: string() }),
      strictObject({ name: string() }),
    ]) {
      const owner: ExtensionShape = {
        name: "owner",
        owns: {
          slots: {
            skills: { version: "1.0", entry },
          },
        },
      };

      expect(
        checkSamples(owner, "skills", [[{ name: "planning" }]]),
      ).toHaveLength(1);
    }
  });

  test("names a slot the extension does not own", () => {
    expect(() => checkSamples(host, "rules", samples)).toThrow(
      'host owns no slot "rules"',
    );
  });
});
