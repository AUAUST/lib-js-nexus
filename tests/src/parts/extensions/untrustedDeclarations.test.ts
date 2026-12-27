import { literal, looseObject, object, union } from "valibot";
import { describe, expect, test } from "vitest";

import {
  checkSamples,
  collectExtensions,
  loadListedPackage,
  type EntryShape,
  type ExtensionChoice,
  type ExtensionShape,
} from "@auaust/nexus/extensions";

import { catchFrom } from "#tests/helpers/catchFrom.ts";

interface TestExtension extends ExtensionShape<
  Readonly<Record<string, EntryShape>>
> {}

function collect(
  extensions: readonly TestExtension[],
  choice?: ExtensionChoice,
) {
  return collectExtensions(extensions, {
    isActive: () => true,
    choices: choice === undefined
      ? new Map()
      : new Map([["guest", { statement: "extensions[0]", choice }]]),
  });
}

function own(slots: object): TestExtension {
  return {
    name: "host",
    package: { name: "@host/tool", version: "1.0.0" },
    owns: { slots },
  };
}

function contribute(contributes: object): TestExtension {
  return { name: "guest", contributes };
}

describe("collectExtensions", () => {
  test("refuses a slot of a kind it does not know", () => {
    expect(() => {
      return collect([
        own({
          skills: { kind: "tree" },
        }),
      ]);
    }).toThrow("tree");
  });

  test("refuses a slot's package without name and version", () => {
    expect(() => {
      return collect([
        own({
          skills: { package: "@guide/skills" },
        }),
      ]);
    }).toThrow("states a `package` that is no name and version");
  });

  test("states once what makes a slot unreadable", () => {
    const error = catchFrom(() => {
      return collect([
        own({
          skills: { version: "two" },
        }),
        contribute({ skills: [{ name: "a" }] }),
      ]);
    });

    expect(String(error).match(/cannot be read/gu)).toHaveLength(1);
  });

  test("names an entry two slots share by each slot's scope", () => {
    const shared = { name: "a", category: "x" };

    const registry = collect(
      [
        own({
          plain: {},
          scoped: { nameScope: "category" },
        }),
        contribute({ plain: [shared], scoped: [shared] }),
      ],
      {
        scoped: { "x/a": false },
      },
    );

    expect(registry.registered("scoped")).toHaveLength(0);
    expect(registry.registered("plain")).toHaveLength(1);
  });

  test("reads the former names of a class instance", () => {
    class Subscriber {
      public readonly name = "current";
      public readonly formerNames = ["former"];

      public load() {
        return () => {};
      }
    }

    const registry = collect([
      own({
        built: { kind: "hook" },
      }),
      contribute({ built: [new Subscriber()] }),
    ]);

    expect(registry.resolve("built", "former")).toMatchObject({
      renamedTo: "current",
    });
  });

  test("names an entry that is no object", () => {
    expect(() => {
      return collect([
        own({
          built: { kind: "hook" },
        }),
        contribute({ built: [null] }),
      ]);
    }).toThrow('guest\'s entry 0 in slot "built"');
  });

  test.for([{ name: 1 }, { stage: 1 }, { reads: "a" }, { produces: [1] }])(
    "refuses %o in a slot stating no form",
    (entry) => {
      expect(() => {
        return collect([
          own({
            skills: { edges: true },
          }),
          contribute({ skills: [entry] }),
        ]);
      }).toThrow(`\`${Object.keys(entry).join()}\``);
    },
  );
});

test("reads the default export of a module a listed package's key is in", async () => {
  const agents = "data:text/javascript,export default { skills: [{ name: 'a' }] }";

  const listed = await loadListedPackage("guest", {
    source: "tool.config.ts",
    statement: undefined,
    extensions: [
      own({
        skills: {
          packages: { path: "agents", key: "skills" },
        },
      }),
    ],
    find: () => {
      return Promise.resolve({
        version: "1.0.0",
        root: "file:///guest/",
        locate: () => {
          return Promise.resolve({
            package: "guest",
            specifier: "guest/agents",
            load: () => {
              return import(agents);
            },
          });
        },
      });
    },
  });

  expect(listed.contributes).toEqual({ skills: [{ name: "a" }] });
});

test("checkSamples fails when one entry of a sample hides its unknown fields", () => {
  const entry = union([
    object({ kind: literal("a") }),
    looseObject({ kind: literal("b") }),
  ]);

  expect(
    checkSamples(
      own({
        skills: { entry },
      }),
      "skills",
      [[{ kind: "a" }, { kind: "b" }]],
    ),
  ).toHaveLength(1);
});
