import { readdir } from "node:fs/promises";
import { basename, join } from "node:path";

import { get } from "@auaust/toolkit/object";

import type { ConfigForm, ConfigLookup } from "#parts/config/types";

const configDirectory = ".config";

const absentCodes: ReadonlySet<unknown> = new Set([
  "ENOENT",
  "ENOTDIR",
  "EACCES",
  "EPERM",
]);

async function listNames(directory: string): Promise<ReadonlySet<string>> {
  try {
    return new Set(await readdir(directory));
  } catch (error) {
    if (absentCodes.has(get(error, "code"))) {
      return new Set();
    }

    throw error;
  }
}

async function findForm(
  directory: string,
  form: ConfigForm,
  { name, extensions }: ConfigLookup,
): Promise<readonly string[]> {
  const parent = form === "root" ? directory : join(directory, configDirectory);
  const stems = form === "root" ? [`${name}.config`] : [name, `${name}.config`];

  const names = await listNames(parent);

  return stems
    .flatMap((stem) => extensions.map((extension) => `${stem}${extension}`))
    .filter((file) => names.has(file))
    .map((file) => join(parent, file));
}

/**
 * Finds the tool's config file `directory` holds, in any form of the lookup;
 * none in `.config/` itself when the lookup reads it from the directory above.
 *
 * @throws When several files are present, naming them.
 */
export async function findConfigFile(
  directory: string,
  lookup: ConfigLookup,
): Promise<string | undefined> {
  if (
    basename(directory) === configDirectory &&
    lookup.forms.includes("directory")
  ) {
    return;
  }

  const found = await Promise.all(
    lookup.forms.map(async (form) => findForm(directory, form, lookup)),
  );

  const files = found.flat();

  if (files.length > 1) {
    throw new Error(
      `Several ${lookup.name} configs found: ${files.join(" and ")}. Keep one of them.`,
    );
  }

  return files[0];
}
