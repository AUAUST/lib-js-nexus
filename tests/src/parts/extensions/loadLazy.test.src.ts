import { expect, test } from "vitest";

import { loadLazy } from "#parts/extensions/utils/loadLazy.ts";

function importModule(source: string): Promise<{ readonly default: number }> {
  return import(
    `data:text/javascript,${encodeURIComponent(source)}`
  ) as Promise<{
    readonly default: number;
  }>;
}

test("gives a value as it is, or a module's default export", async () => {
  const value = { default: 1 };

  expect(await loadLazy({ load: () => value })).toBe(value);

  expect(
    await loadLazy({
      load: () => importModule("export default 1; export const other = 2;"),
    }),
  ).toBe(1);
});

test("fails on a module without a default export, naming its exports", async () => {
  await expect(
    loadLazy({ load: () => importModule("export const only = 1;") }),
  ).rejects.toThrow("exports only");
});
