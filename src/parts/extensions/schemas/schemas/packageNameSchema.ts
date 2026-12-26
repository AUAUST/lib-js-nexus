import { check, pipe, string } from "valibot";

import { isPackageName } from "#parts/extensions/utils/isPackageName.ts";

/**
 * An npm package name, scoped or not, without a version or subpath.
 */
export const packageNameSchema = pipe(
  string(),
  check(isPackageName, "Expected an npm package name"),
);
