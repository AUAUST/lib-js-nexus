import { describe, expect, test } from "vitest";

import { createSkillForms } from "#tests/helpers/createSkillForms.ts";
import {
  readFrom,
  recognise,
  type Forms,
  type Outcome,
  type Reading,
} from "#versions/forms";

const forms = createSkillForms();

function readRecognised(
  forms: Forms<unknown>,
  value: unknown,
): Outcome<unknown> {
  return readFrom(forms, recognise(forms, value), value);
}

describe("recognise", () => {
  test("upgrades alone the entry of a list in a former form", () => {
    const entries = [
      { title: "shape", visibility: "private" },
      { name: "planning" },
      { title: "walking", visibility: "private" },
    ];

    expect(entries.map((entry) => readRecognised(forms, entry))).toMatchObject([
      {
        status: "read",
        value: entries[0],
      },
      {
        status: "read",
        value: { title: "planning", visibility: "public" },
      },
      {
        status: "read",
        value: entries[2],
      },
    ]);
  });

  test("prefers the form a renamed optional field belongs to", () => {
    function readOptional(field: string) {
      return {
        read(value: object): Reading<object> {
          return {
            value,
            unknown: Object.keys(value)
              .filter((key) => key !== field)
              .map((key) => [key]),
          };
        },
      };
    }

    const renamed = {
      current: readOptional("reviewing"),
      former: [
        {
          ...readOptional("merging"),
          upgrade: () => {
            return {
              value: { reviewing: "opus" },
            };
          },
        },
      ],
    };

    expect(readRecognised(renamed, { merging: "opus" })).toMatchObject({
      value: { reviewing: "opus" },
      unknown: [],
    });
  });

  test("refuses a value no form reads for what the current one expects", () => {
    expect(readRecognised(forms, { title: 4 })).toMatchObject({
      status: "unreadable",
      issues: [{ path: ["title"] }, { path: ["visibility"] }],
    });
  });

  test("keeps to the current form a value whose newest field it refuses", () => {
    expect(
      readRecognised(forms, { title: "planning", visibility: 4 }),
    ).toMatchObject({
      status: "unreadable",
      issues: [{ path: ["visibility"] }],
    });
  });

  test("stops at an upgrade lacking a fact", () => {
    expect(readRecognised(forms, { title: "secret" })).toStrictEqual({
      status: "stopped",
      lacks: {
        fact: 'the visibility of "secret"',
        statedIn: "skills.secret.visibility",
      },
      unknown: [],
      lost: [],
    });
  });

  test("names the unknown fields of a value it refuses or stops", () => {
    expect(
      [
        { title: "secret", visiblity: "private" },
        { visibility: "private", titel: "planning" },
      ].map((entry) => readRecognised(forms, entry)),
    ).toMatchObject([
      { status: "stopped", unknown: [["visiblity"]] },
      { status: "unreadable", unknown: [["titel"]] },
    ]);
  });
});
