import {
  array,
  boolean,
  maxValue,
  number,
  pipe,
  record,
  string,
} from "valibot";
import { describe, expect, expectTypeOf, test } from "vitest";

import {
  declare,
  declareObject,
  declareRecord,
  declareReference,
} from "@auaust/nexus/options";

describe("declare", () => {
  test("computes a default from the context and explains it", () => {
    const section = declareObject(
      {
        typed: declare(boolean(), {
          description: "Typed.",
          optional: {
            explain: "`other.flag`",
            compute(context: { flag: boolean }) {
              return context.flag;
            },
          },
        }),
      },
      {
        optional: true,
        disable: {
          value: { typed: false },
        },
      },
    );

    expect(
      section.resolve(undefined, {
        context: { flag: true },
        path: ["s"],
      }),
    ).toMatchObject({
      typed: true,
      enabled: true,
    });

    expect(
      section.resolve(
        {
          typed: false,
        },
        {
          context: { flag: true },
          path: ["s"],
        },
      ).typed,
    ).toBe(false);

    expect(
      section.resolve(false, {
        context: { flag: true },
        path: ["s"],
      }),
    ).toEqual({
      typed: false,
      enabled: false,
    });

    expect(JSON.stringify(section.entries.typed.schema)).toContain(
      JSON.stringify("Typed.\n@default `other.flag`").slice(1, -1),
    );
  });

  test("requires the contexts of its entries and of its own default", () => {
    const section = declareObject(
      {
        plain: declare(boolean()),
        flagged: declare(boolean(), {
          optional: {
            explain: "`flag`",
            compute(context: { readonly flag: boolean }) {
              return context.flag;
            },
          },
        }),
      },
      {
        optional: {
          explain: "`enabled`",
          compute(context: { readonly enabled: boolean }) {
            return context.enabled ? { plain: true } : false;
          },
        },
        disable: {
          value: { flagged: false },
        },
      },
    );

    expectTypeOf(section.resolve)
      .parameter(1)
      .toHaveProperty("context")
      .toEqualTypeOf<
        { readonly flag: boolean } & { readonly enabled: boolean }
      >();
  });

  test("requires no context when no entry reads one", () => {
    const section = declareObject({
      plain: declare(boolean()),
    });

    expectTypeOf(section.resolve)
      .parameter(1)
      .toHaveProperty("context")
      .toBeUnknown();
  });

  test("infers no context for an entry declared in place", () => {
    const section = declareObject({
      plain: declare(boolean()),
      members: declareRecord(string(), declare(string())),
      reference: declareReference(() => declare(boolean())),
    });

    expectTypeOf(section.entries.plain.resolve)
      .parameter(1)
      .toHaveProperty("context")
      .toBeUnknown();

    expectTypeOf(section.entries.members.resolve)
      .parameter(1)
      .toHaveProperty("context")
      .toBeUnknown();

    expectTypeOf(section.entries.reference.resolve)
      .parameter(1)
      .toHaveProperty("context")
      .toBeUnknown();
  });

  test("takes the types a reference states, whichever its target", () => {
    const reference = declareReference<boolean, boolean, { readonly a: 1 }>(
      () => declare(boolean()),
    );

    expectTypeOf(reference.resolve)
      .parameter(1)
      .toHaveProperty("context")
      .toEqualTypeOf<{ readonly a: 1 }>();
  });

  test("widens an empty default to the option's own type", () => {
    const labels = declare(record(string(), number()), {
      optional: {
        value: {},
      },
    });

    const merged = declare(record(string(), number()), {
      optional: {
        value: {},
      },
      adjust(input, fallback) {
        return { ...fallback(), ...input };
      },
    });

    const names = declare(array(string()), {
      optional: { value: [] },
    });

    const disabled = declare(string(), {
      optional: { value: [] },
    });

    expectTypeOf(
      labels.resolve({}, { context: undefined, path: ["o"] }).a,
    ).toEqualTypeOf<number>();

    expectTypeOf(
      merged.resolve({}, { context: undefined, path: ["o"] }).a,
    ).toEqualTypeOf<number>();

    expectTypeOf(
      names.resolve([], { context: undefined, path: ["o"] }),
    ).toExtend<readonly string[]>();

    expectTypeOf(
      names.resolve([], { context: undefined, path: ["o"] })[0],
    ).toEqualTypeOf<string>();

    expectTypeOf(
      disabled.resolve("", { context: undefined, path: ["o"] }),
    ).toEqualTypeOf<string | readonly []>();
  });

  test("validates with the schema narrowed by the context", () => {
    const limited = declare(number(), {
      schema: (context: { max: number }) => {
        return pipe(number(), maxValue(context.max));
      },
      optional: { value: 1 },
    });

    expect(
      limited.resolve(5, {
        context: { max: 9 },
        path: ["n"],
      }),
    ).toBe(5);

    expect(() => {
      return limited.resolve(5, {
        context: { max: 3 },
        path: ["n"],
      });
    }).toThrow(/^Invalid n:\n- n is invalid/);
  });
});

describe("declareRecord", () => {
  test("checks the resolved record with `assertResolved`", () => {
    const seen: unknown[] = [];

    const lengths = declareRecord(
      string(),
      declare(string(), {
        optional: { value: 0 },
        adjust(input) {
          return input.length;
        },
      }),
      {
        assertResolved(output, name) {
          seen.push(output);

          if (output.b === 0) {
            throw new Error(`${name}.b must not be empty`);
          }
        },
      },
    );

    expect(
      lengths.resolve({ a: "xy" }, { context: undefined, path: ["r"] }),
    ).toEqual({ a: 2 });

    expect(seen).toEqual([{ a: 2 }]);

    expect(() => {
      return lengths.resolve({ b: "" }, { context: undefined, path: ["r"] });
    }).toThrow("r.b must not be empty");
  });
});
