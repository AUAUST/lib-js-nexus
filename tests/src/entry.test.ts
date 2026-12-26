import { expect, test } from "vitest";

import * as library from "@auaust/nexus";

test("the package entry loads", () => {
  expect(library).toBeDefined();
});
