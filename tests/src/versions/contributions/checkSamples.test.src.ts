import { describe, expect, test } from "vitest";

import { createForm } from "#tests/helpers/createForm.ts";
import { createSkillContract } from "#tests/helpers/createSkillContract.ts";
import { checkSamples } from "#versions/contributions";

const skillContract = createSkillContract();

const samples = [
  [{ name: "planning" }],
  { version: "2.0", entries: [{ title: "planning" }, { title: "secret" }] },
  { version: "3.0", entries: [{ title: "planning", visibility: "public" }] },
];

describe("checkSamples", () => {
  test("passes when each accepted version is read whole or stops on purpose", () => {
    expect(checkSamples(skillContract, samples)).toStrictEqual([]);
  });

  test("fails on a break made without a breaking version", () => {
    const broken = {
      ...skillContract,
      version: "3.2",
      current: createForm("title", "audience"),
    };

    expect(checkSamples(broken, samples)).toContainEqual(
      expect.stringContaining("its sample of version 3.0"),
    );
  });

  test("fails on an upgrade losing a field", () => {
    const lossy = {
      ...skillContract,
      former: [
        {
          ...createForm("name"),
          upgrade: ({ name }: { readonly name: string }) => {
            return {
              value: { name, title: name },
            };
          },
        },
        ...(skillContract.former ?? []).slice(1),
      ],
    };

    expect(checkSamples(lossy, samples)).toStrictEqual([
      expect.stringContaining("`name` is lost in an upgrade"),
    ]);
  });

  test("fails on an accepted version without a sample", () => {
    expect(checkSamples(skillContract, samples.slice(1))).toStrictEqual([
      expect.stringContaining("version 1 without a sample"),
    ]);
  });
});
