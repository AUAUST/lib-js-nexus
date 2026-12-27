import { execFileSync } from "node:child_process";

import { expect, test } from "vitest";

const listLoaded = `
  import { registerHooks } from "node:module";

  const loaded = [];

  registerHooks({
    resolve(specifier, context, next) {
      loaded.push(specifier);

      return next(specifier, context);
    },
  });

  await import(process.argv[1]);

  console.log(JSON.stringify(loaded.filter((specifier) => {
    return !specifier.startsWith(".") && specifier !== process.argv[1];
  })));
`;

test.each([
  ["@auaust/nexus/extensions", ["leven"]],
  ["@auaust/nexus/extensions/schemas", ["valibot"]],
  ["@auaust/nexus/options", ["leven", "valibot"]],
])("importing %s loads from other packages only %o", (entry, expected) => {
  const output = execFileSync(
    process.execPath,
    ["--input-type=module", "--eval", listLoaded, entry],
    { encoding: "utf-8" },
  );

  expect(new Set(JSON.parse(output))).toEqual(new Set(expected));
});
