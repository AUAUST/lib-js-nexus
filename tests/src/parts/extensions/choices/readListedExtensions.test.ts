import { describe, expect, test } from "vitest";

import { readListedExtensions } from "@auaust/nexus/extensions";

const config = {
  source: "host.config.ts",
  builtins: [{ name: "builtin", formerNames: ["bundled"] }],
};

const local = { name: "local" };

describe("readListedExtensions", () => {
  test("flattens what a config lists, a choice listing the package it names", () => {
    const { extensions, choices } = readListedExtensions(
      [
        local,
        [
          "listed",
          {
            "listed": { rules: false },
            "bundled": false,
            "unlisted": true,
            "*": false,
          },
        ],
      ],
      config,
    );

    expect(extensions).toEqual([local, "listed", "unlisted"]);

    expect(Object.fromEntries(choices)).toEqual({
      "listed": {
        statement: 'extensions[1][1]["listed"]',
        choice: { rules: false },
      },
      "bundled": {
        statement: 'extensions[1][1]["bundled"]',
        choice: false,
      },
      "unlisted": {
        statement: 'extensions[1][1]["unlisted"]',
        choice: true,
      },
      "*": {
        statement: 'extensions[1][1]["*"]',
        choice: false,
      },
    });
  });

  test("fails on two choices for one library, naming both", () => {
    expect(() => {
      return readListedExtensions<typeof local>(
        [{ library: true }, { library: false }],
        config,
      );
    }).toThrow(
      'Invalid extensions config in host.config.ts:\nextensions[0]["library"] and extensions[1]["library"] both state what to take of "library"',
    );
  });
});
