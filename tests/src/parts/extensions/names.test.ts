import { object, optional, string } from "valibot";
import { describe, expect, test } from "vitest";

import {
  collectExtensions,
  loadListedPackage,
  type EntryShape,
  type ExtensionChoice,
  type ExtensionShape,
} from "@auaust/nexus/extensions";

interface Skill extends EntryShape {
  readonly group?: string | undefined;
}

interface TestExtension extends ExtensionShape<
  Readonly<Record<string, Skill>>
> {}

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
} satisfies TestExtension;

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
} satisfies TestExtension;

const rival = {
  name: "rival",
  contributes: {
    skills: [{ name: "prose", group: "docs" }],
  },
} satisfies TestExtension;

function collect(
  extensions: readonly TestExtension[],
  choices: Readonly<Record<string, ExtensionChoice>> = {},
) {
  return collectExtensions<TestExtension>(extensions, {
    isActive: () => true,
    choices: new Map(
      Object.entries(choices).map(([name, choice]) => {
        return [name, { statement: `extensions["${name}"]`, choice }];
      }),
    ),
  });
}

function listRenamed({ findings }: ReturnType<typeof collect>) {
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
    const registry = collect([host, guest]);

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
      const registry = collect(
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
    const registry = collect([host, guest]);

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
    const listed = await loadListedPackage("@guest/skills", {
      find: () => {
        return Promise.resolve({
          version: "1.4.0",
          root: "file:///project/node_modules/@guest/skills/",
          locate: () => {
            return Promise.resolve({
              package: "@guest/skills",
              specifier: "@guest/skills/agents",
              load: () => {
                return {
                  abilities: [{ name: "testing", formerNames: ["checks"] }],
                };
              },
            });
          },
        });
      },
      source: "host.config.ts",
      extensions: [host],
      statement: undefined,
    });

    const registry = collect([host, listed]);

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

    expect(() => collect(extensions)).toThrow(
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

    expect(() => collect([host, guest, claimant])).toThrow(
      '"docs/prose" is a former name of both "writing" from guest and "novel" from claimant',
    );

    const withoutRival = collect(extensions, {
      "*": {
        skills: { "docs/prose": false },
      },
    });

    expect(withoutRival.resolve("skills", "prose")).toMatchObject({
      status: "known",
      renamedTo: "docs/writing",
    });

    const withoutGuest = collect(extensions, {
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
    expect(() => collect([host, { name: "core" }])).toThrow(
      '"core" is the name of extension "core" and a former name of extension "host"',
    );

    expect(() => {
      return collect([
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
      return collect([host, guest], { core: true, host: false });
    }).toThrow(
      'extensions["core"] and extensions["host"] both state what to take of "host"',
    );

    expect(() => {
      return collect([host, guest], {
        guest: { abilities: true, skills: false },
      });
    }).toThrow('states twice what to take of the slot "skills"');

    expect(() => {
      return collect([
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

    expect(() => collect([host, malformed])).toThrow(
      'malformed\'s entry 0 in slot "skills" states `formerNames`',
    );
  });
});

describe("resolve", () => {
  test("checks a list of names, suggesting a replacement for the unknown", () => {
    const registry = collect(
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
    expect(() => collect([host, guest], choices)).toThrow(suggestion);
  });

  test("fails in a selection with the same suggestion", async () => {
    await expect(
      collect([host, guest]).select("engines", "vitte", undefined),
    ).rejects.toThrow('did you mean "vite"?');
  });
});
