import { expect, test } from "vitest";

import { describeThrown } from "#parts/config/utils/describeThrown.ts";

test("shows the fields of a thrown plain object", () => {
  expect(describeThrown({ code: "ENOENT", path: "a.json" })).toBe(
    '{ code: "ENOENT", path: "a.json" }',
  );
});
