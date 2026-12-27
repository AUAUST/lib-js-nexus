import { object, optional, string } from "valibot";
import { describe, expect, test } from "vitest";

import type { ExtensionChoice } from "@auaust/nexus/extensions";

import { collectSkills } from "#tests/helpers/collectSkills.ts";
import { listGuestPackage } from "#tests/helpers/listGuestPackage.ts";
import type { SkillExtension } from "#tests/helpers/SkillExtension.ts";

const host = {
  name: "host",
  formerNames: ["core"],
  package: {
    name: "@host/tool",
    version: "5.2.0",
  },
  owns: {
    slots: {
      skills: {
        formerNames: ["abilities"],
        nameScope: "group",
        packages: { path: "agents", key: "skills" },
        entry: object({ name: string(), group: optional(string()) }),
      },
      engines: {
        kind: "bucket",
      },
    },
  },
} satisfies SkillExtension;

const guest = {
  name: "guest",
  requires: ["core"],
  contributes: {
    abilities: [
      {
        name: "planning",
        group: "work",
      },
      {
        name: "writing",
        group: "docs",
        formerNames: ["prose", "text/drafting"],
      },
    ],
    engines: [
      {
        name: "vite",
        formerNames: ["bundler"],
      },
    ],
  },
} satisfies SkillExtension;

const rival = {
  name: "rival",
  contributes: {
    skills: [{ name: "prose", group: "docs" }],
  },
} satisfies SkillExtension;

function listRenamed({ findings }: ReturnType<typeof collectSkills>) {
  return findings.flatMap((finding) => {
    return finding.kind === "renamed"
      ? [[finding.source, finding.former, finding.current]]
      : [];
  });
}

const referring = [
  ["guest", "abilities", "skills"],
  ["guest", "core", "host"],
];

describe("former names", () => {
  test("reach the current extension and slot from an extension, each with one notice", async () => {
    const registry = collectSkills([host, guest]);

    expect(registry.registered("skills")).toMatchObject([
      {
        entry: { name: "planning" },
      },
      {
        entry: { name: "writing", group: "docs" },
        formerNames: ["prose", "text/drafting"],
      },
    ]);

    expect(registry.registered("skills")[1]?.entry).not.toHaveProperty(
      "formerNames",
    );

    expect(listRenamed(registry)).toEqual(referring);

    await expect(registry.isActive("core", undefined)).resolves.toBe(true);
  });

  test.each(["prose", "docs/prose", "drafting", "text/drafting"])(
    "reach an entry by %s in a choice",
    (name) => {
      const registry = collectSkills(
        [
          {
            ...guest,
            formerNames: ["visitor"],
          },
          host,
        ],
        {
          visitor: {
            abilities: { [name]: false },
          },
        },
      );

      expect(registry.leftOut("skills")).toMatchObject([
        {
          entry: { name: "writing" },
        },
      ]);

      expect(registry.registered("skills")).toHaveLength(1);

      expect(listRenamed(registry)).toEqual([
        ['extensions["visitor"]', "visitor", "guest"],
        ['extensions["visitor"]', "abilities", "skills"],
        ['extensions["visitor"]["abilities"]', name, "docs/writing"],
        ...referring,
      ]);
    },
  );

  test("reach an entry in a selection, noticed where its statement says", async () => {
    const registry = collectSkills([host, guest]);

    for (const name of ["bundler", "bundler", "vite"]) {
      await expect(
        registry.select("engines", name, undefined, "engine"),
      ).resolves.toMatchObject({
        entry: { name: "vite" },
      });
    }

    expect(listRenamed(registry)).toEqual([
      ...referring,
      ["engine", "bundler", "vite"],
    ]);
  });

  test("reach the slot a package states by one", async () => {
    const listed = await listGuestPackage(host, {
      abilities: [{ name: "testing", formerNames: ["checks"] }],
    });

    const registry = collectSkills([host, listed]);

    expect(registry.resolve("skills", "checks")).toMatchObject({
      status: "known",
      contribution: {
        entry: { name: "testing" },
      },
    });

    expect(registry.findings).toMatchObject([
      {
        kind: "renamed",
        source: "@guest/skills",
        former: "abilities",
      },
    ]);
  });

  test("fail the load when disputed, unless a choice leaves one entry out", () => {
    const extensions = [host, guest, rival];

    expect(() => collectSkills(extensions)).toThrow(
      '"docs/prose" is the name of "prose" from rival and a former name of "writing" from guest',
    );

    const claimant = {
      name: "claimant",
      contributes: {
        skills: [
          {
            name: "novel",
            group: "docs",
            formerNames: ["prose"],
          },
        ],
      },
    };

    expect(() => collectSkills([host, guest, claimant])).toThrow(
      '"docs/prose" is a former name of both "writing" from guest and "novel" from claimant',
    );

    const withoutRival = collectSkills(extensions, {
      "*": {
        skills: { "docs/prose": false },
      },
    });

    expect(withoutRival.resolve("skills", "prose")).toMatchObject({
      status: "known",
      renamedTo: "docs/writing",
    });

    const withoutGuest = collectSkills(extensions, {
      guest: {
        skills: { writing: false },
      },
    });

    expect(withoutGuest.resolve("skills", "docs/prose")).toMatchObject({
      status: "known",
      renamedTo: undefined,
      contribution: {
        extension: { name: "rival" },
      },
    });
  });

  test("fail the load when two extensions or slots dispute one", () => {
    expect(() => collectSkills([host, { name: "core" }])).toThrow(
      '"core" is the name of extension "core" and a former name of extension "host"',
    );

    expect(() => {
      return collectSkills([
        host,
        {
          name: "other",
          owns: {
            slots: {
              abilities: {},
            },
          },
        },
      ]);
    }).toThrow(
      '"abilities" is the name of slot "abilities" of other and a former name of slot "skills" of host',
    );
  });

  test("fail the load when stated beside the current one", () => {
    expect(() => {
      return collectSkills([host, guest], { core: true, host: false });
    }).toThrow(
      'extensions["core"] and extensions["host"] both state what to take of "host"',
    );

    expect(() => {
      return collectSkills([host, guest], {
        guest: { abilities: true, skills: false },
      });
    }).toThrow('states twice what to take of the slot "skills"');

    expect(() => {
      return collectSkills([
        host,
        {
          name: "both",
          contributes: { abilities: [], skills: [] },
        },
      ]);
    }).toThrow('both contributes to slot "skills" under its current name');
  });

  test("fail the load when they are no list of names", () => {
    const malformed = {
      name: "malformed",
      contributes: {
        skills: [{ name: "a", formerNames: "b" }] as never,
      },
    };

    expect(() => collectSkills([host, malformed])).toThrow(
      'malformed\'s entry 0 in slot "skills" states `formerNames`',
    );
  });
});

describe("resolve", () => {
  test("checks a list of names, suggesting a replacement for the unknown", () => {
    const registry = collectSkills(
      [
        host,
        guest,
        {
          name: "other",
          contributes: {
            skills: [{ name: "planning", group: "home" }],
          },
        },
      ],
      {
        guest: {
          skills: { writing: false },
        },
      },
    );

    expect(
      ["work/planning", "prose", "planning", "work/planing", "zzz"].map(
        (name) => registry.resolve("skills", name),
      ),
    ).toMatchObject([
      {
        status: "known",
        renamedTo: undefined,
        isLeftOut: false,
      },
      {
        status: "known",
        renamedTo: "docs/writing",
        isLeftOut: true,
      },
      {
        status: "ambiguous",
        candidates: ["work/planning", "home/planning"],
      },
      {
        status: "unknown",
        closest: "work/planning",
      },
      {
        status: "unknown",
        closest: undefined,
      },
    ]);
  });
});

describe("an unknown name", () => {
  test.each<[string, Readonly<Record<string, ExtensionChoice>>]>([
    [
      'did you mean "guest"?',
      {
        gest: false,
      },
    ],
    [
      'did you mean "skills"?',
      {
        guest: { skils: false },
      },
    ],
    [
      'did you mean "docs/writing"?',
      {
        guest: {
          skills: { writting: false },
        },
      },
    ],
  ])("fails in a choice with %s", (suggestion, choices) => {
    expect(() => collectSkills([host, guest], choices)).toThrow(suggestion);
  });

  test("fails in a selection with the same suggestion", async () => {
    await expect(
      collectSkills([host, guest]).select("engines", "vitte", undefined),
    ).rejects.toThrow('did you mean "vite"?');
  });
});
