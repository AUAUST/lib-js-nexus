import { expect, test } from "vitest";

import * as installed from "@auaust/nexus/extensions";

import { catchFrom } from "#tests/helpers/catchFrom.ts";
import { collectSkills } from "#tests/helpers/collectSkills.ts";
import { installOtherCopy } from "#tests/helpers/installOtherCopy.ts";
import { listGuestPackage } from "#tests/helpers/listGuestPackage.ts";
import { ownCopy } from "#tests/helpers/ownCopy.ts";
import type { SkillExtension } from "#tests/helpers/SkillExtension.ts";

type Copy = typeof ownCopy;

/**
 * An extension opening `skills` with the schemas of `copy`.
 */
function openSkills({ options, valibot }: Copy) {
  const { object, optional, string } = valibot;

  const upgrade = ({ title }: { readonly title: string }) => {
    return {
      value: { name: title, group: "all" },
    };
  };

  return {
    name: "guide",
    formerNames: ["manual"],
    package: {
      name: "@guide/skills",
      version: "2.3.0",
    },
    owns: {
      slots: {
        skills: {
          formerNames: ["abilities"],
          packages: { path: "agents", key: "skills" },
          version: "2.0",
          entry: object({ name: string(), group: optional(string()) }),
          former: [{ entry: object({ title: string() }), upgrade }],
        },
        strict: {
          entry: options.declareObject({
            name: options.declare(string()),
          }).schema,
        },
      },
    },
  };
}

async function collectFrom(copy: Copy) {
  const opener: SkillExtension = openSkills(copy);

  const listed = await listGuestPackage(
    opener,
    { abilities: [{ title: "planning" }] },
    copy.extensions,
  );

  const tool: SkillExtension = {
    name: "tool",
    requires: ["manual"],
    contributes: {
      skills: {
        version: "2.1",
        entries: [
          {
            name: "writing",
            formerNames: ["prose"],
            color: "red",
          } as never,
        ],
      },
      strict: [
        {
          name: "a",
        },
      ],
    },
  };

  const registry = collectSkills([opener, listed, tool]);

  return {
    skills: registry.registered("skills").map(({ entry }) => entry),
    strict: registry.registered("strict").map(({ entry }) => entry),
    renamed: registry.resolve("skills", "prose"),
    findings: registry.findings,
  };
}

function refuse(extensions: readonly SkillExtension[]): unknown {
  return catchFrom(() => collectSkills(extensions));
}

test("collects extensions made through another copy as its own", async () => {
  const other = await installOtherCopy();

  expect(other.extensions.collectExtensions).not.toBe(
    installed.collectExtensions,
  );

  const collected = await collectFrom(other);

  expect(collected).toMatchObject({
    skills: [{ name: "planning", group: "all" }, { name: "writing" }],
    strict: [{ name: "a" }],
    renamed: { renamedTo: "writing" },
  });

  expect(new Set(collected.findings.map(({ kind }) => kind))).toEqual(
    new Set(["renamed", "upgraded", "unknown"]),
  );

  expect(collected).toEqual(await collectFrom(ownCopy));
});

test("refuses what another copy's schemas refuse as its own do", async () => {
  function refuseFrom(copy: Copy) {
    return refuse([
      openSkills(copy),
      {
        name: "tool",
        contributes: {
          skills: { version: "2.0", entries: [{ name: 1 } as never] },
          strict: [{ name: "a", nmae: "b" } as never],
        },
      },
    ]);
  }

  const refusal = refuseFrom(await installOtherCopy());

  expect(refusal).toBeInstanceOf(installed.ExtensionsError);
  expect(refusal).toEqual(refuseFrom(ownCopy));
});

test("reports a contract another copy cannot declare as its own", async () => {
  function refuseFrom({ options, valibot }: Copy) {
    const { lazy, string } = valibot;

    return refuse([
      {
        name: "guide",
        owns: {
          slots: {
            skills: {
              entry: lazy(() => {
                return options.declareObject({
                  name: options.declare(string()),
                  title: options.declare(string(), { formerNames: ["name"] }),
                }).schema;
              }) as never,
            },
          },
        },
      },
      {
        name: "tool",
        contributes: { skills: [{ name: "a" }] },
      },
    ]);
  }

  const refusal = refuseFrom(await installOtherCopy());

  expect(refusal).toBeInstanceOf(installed.ExtensionsError);
  expect(refusal).toEqual(refuseFrom(ownCopy));
});
