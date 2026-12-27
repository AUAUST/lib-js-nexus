import { readFile, realpath } from "node:fs/promises";
import { dirname, join } from "node:path";

import { get } from "@auaust/toolkit/object";
import { isString } from "@auaust/toolkit/string";

import type { InstalledPackage } from "#parts/surfaces/types";

const absentCodes: ReadonlySet<unknown> = new Set(["ENOENT", "ENOTDIR"]);

async function readManifest(file: string): Promise<unknown> {
  try {
    return JSON.parse(await readFile(file, "utf-8"));
  } catch (cause) {
    if (absentCodes.has(get(cause, "code"))) {
      return;
    }

    throw new Error(`Cannot read ${file}`, { cause });
  }
}

function listAncestors(directory: string): readonly string[] {
  const parent = dirname(directory);

  return parent === directory
    ? [directory]
    : [directory, ...listAncestors(parent)];
}

/**
 * The package `name` the modules of the project at `root` import, looked up in
 * `node_modules` from there upwards; `undefined` when it is not installed.
 */
export async function findInstalledPackage(
  root: string,
  name: string,
): Promise<InstalledPackage | undefined> {
  for (const ancestor of listAncestors(await realpath(root))) {
    const directory = join(ancestor, "node_modules", name);

    const manifest = await readManifest(join(directory, "package.json"));

    if (manifest !== undefined) {
      const version = get(manifest, "version");

      return {
        package: isString(version) ? { name, version } : { name },
        directory,
        exports: get(manifest, "exports"),
      };
    }
  }
}
