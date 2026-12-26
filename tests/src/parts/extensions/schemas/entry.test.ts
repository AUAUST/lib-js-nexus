import { is } from "valibot";
import { expect, test } from "vitest";

import {
  libraryChoicesSchema,
  packageNameSchema,
} from "@auaust/nexus/extensions/schemas";

test.each([
  ["library", true],
  ["@scope/library", true],
  ["library/subpath", false],
  ["./library", false],
])("reads %s as a package name: %s", (name, expected) => {
  expect(is(packageNameSchema, name)).toBe(expected);
});

test.each([
  [
    {
      "library": false,
      "*": {
        rules: true,
        skills: { guide: false },
      },
    },
    true,
  ],
  [
    {
      library: "all",
    },
    false,
  ],
  [
    {
      library: {
        skills: { guide: "yes" },
      },
    },
    false,
  ],
])("reads %o as choices: %s", (choices, expected) => {
  expect(is(libraryChoicesSchema, choices)).toBe(expected);
});
