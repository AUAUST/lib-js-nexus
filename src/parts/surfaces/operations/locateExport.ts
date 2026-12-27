import { stat } from "node:fs/promises";
import { join } from "node:path";
import process from "node:process";
import { pathToFileURL } from "node:url";

import { listImportConditions } from "#parts/surfaces/utils/listImportConditions.ts";
import { resolveExport } from "#parts/surfaces/utils/resolveExport.ts";
import type { InstalledPackage, LocatedExport } from "#parts/surfaces/types";

async function isFile(url: URL): Promise<boolean> {
  const found = await stat(url).catch(() => {});

  return found?.isFile() ?? false;
}

/**
 * The module `import()` would load for `path` of an installed package, evaluating
 * nothing; `undefined` when the package does not offer it, a path only a pattern
 * matches being offered when its file exists.
 */
export async function locateExport(
  { directory, exports }: InstalledPackage,
  path: string,
): Promise<LocatedExport | undefined> {
  const resolved = resolveExport(
    exports,
    path,
    listImportConditions(process.features),
  );

  if (resolved === undefined) {
    return;
  }

  const url = new URL(
    resolved.target,
    pathToFileURL(join(directory, "package.json")),
  );

  const present = await isFile(url);

  return present || resolved.named ? { url, present } : undefined;
}
