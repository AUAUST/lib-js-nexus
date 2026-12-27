import { expect, test } from "vitest";

import * as installed from "@auaust/nexus/options";

import { installOtherCopy } from "#tests/helpers/installOtherCopy.ts";
import { ownCopy } from "#tests/helpers/ownCopy.ts";

type Copy = typeof ownCopy;

function state(value: unknown): installed.ReadingOptions {
  return {
    owner: {
      name: "tool",
    },
    sources: [
      {
        name: "tool.config.ts",
        kind: "statement",
        value,
      },
    ],
    report() {},
  };
}

function catchFrom(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
}

test("reads a declaration made through another installed copy", async () => {
  const {
    options: other,
    valibot: { number, string },
  } = await installOtherCopy();

  expect(other.declareObject).not.toBe(installed.declareObject);
  expect(number).not.toBe(ownCopy.valibot.number);

  const number0 = other.declare(number(), {
    optional: { value: 0 },
  });

  const options = other.declareObject({
    size: other.declareObject(
      {
        width: number0,
        height: number0,
      },
      {
        optional: {
          value: { width: 1, height: 2 },
        },
      },
    ),
  });

  const retries = other.declare(number(), {
    formerNames: ["attempts"],
    former: [
      {
        schema: string(),
        upgrade: (written: string) => {
          return { value: Number(written) };
        },
      },
    ],
  });

  const renamed = other.declareObject({ retries });

  const { input } = installed.readOptions(renamed, state({ attempts: "3" }));

  expect(input).toEqual({ retries: 3 });

  const { resolve: resolveOptions, entry } = installed.readOptions(options, {
    owner: {
      name: "tool",
    },
    sources: [
      {
        name: "preset",
        kind: "default",
        value: {
          size: { width: 3 },
        },
      },
    ],
    report() {},
  });

  expect(resolveOptions(undefined)).toEqual({
    size: { width: 3, height: 2 },
  });

  expect(entry("size").resolve(undefined)).toEqual({ width: 3, height: 2 });
});

test("reads every kind of option another copy declares, among its own", async () => {
  const {
    options: other,
    valibot: { picklist, string },
  } = await installOtherCopy();

  const options = installed.declareObject({
    tools: other.declareList(picklist(["a", "b", "c"]), {
      optional: { value: ["a", "b"] },
    }),
    named: other.declareRecord(
      string(),
      other.declareReference(() => other.declare(string())),
    ),
    unset: other.declare(string(), {
      optional: other.unset("nothing"),
    }),
  });

  const { resolve } = installed.readOptions(
    options,
    state({
      tools: { append: "c" },
      named: { x: "y" },
    }),
  );

  expect(resolve(undefined)).toEqual({
    tools: ["a", "b", "c"],
    named: { x: "y" },
    unset: undefined,
  });
});

test("refuses values as if the declaration were its own", async () => {
  function refuseFrom({
    options: { declareObject, declare },
    valibot: { number },
  }: Copy) {
    const declaration = declareObject({ width: declare(number()) });

    return catchFrom(() => {
      return installed.readOptions(
        declaration,
        state({ widht: 1, width: "2" }),
      );
    });
  }

  const refusal = refuseFrom(await installOtherCopy());

  expect(refusal).toBeInstanceOf(installed.OptionsError);
  expect(refusal).toEqual(refuseFrom(ownCopy));
});

test("tells an option another copy refuses as it resolves as its own", async () => {
  function refuseFrom({ options: { declare }, valibot: { string } }: Copy) {
    const inner = declare(string(), {
      optional: { value: "" },
      adjust() {
        throw new Error("no such tool");
      },
    });

    const outer = installed.declare(ownCopy.valibot.string(), {
      optional: { value: "" },
      adjust(input, _fallback, resolution) {
        return inner.resolve(input, resolution);
      },
    });

    return catchFrom(() => {
      return installed.readOptions(outer, state("a")).resolve(undefined);
    });
  }

  const refusal = refuseFrom(await installOtherCopy());

  expect(refusal).toBeInstanceOf(installed.OptionsError);
  expect(refusal).toEqual(refuseFrom(ownCopy));
});
