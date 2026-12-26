import { randomUUID } from "node:crypto";
import { realpath } from "node:fs/promises";
import { createRequire } from "node:module";
import { pathToFileURL } from "node:url";

import { loadConfig } from "c12";

import { describeThrown } from "#parts/config/utils/describeThrown.ts";

async function importNatively(id: string): Promise<unknown> {
  const { cache } = createRequire(import.meta.url);

  Reflect.deleteProperty(cache, await realpath(id));

  const url = pathToFileURL(id);

  url.search = `_${randomUUID()}`;

  try {
    return await import(url.href);
  } catch (cause) {
    const message = describeThrown(cause);

    throw new Error(
      `Cannot import ${id}: ${message}. Config files load with Node's type stripping: erasable TypeScript only, with explicit extensions on relative imports.`,
      { cause },
    );
  }
}

/**
 * Imports a config file through c12 without rc files, `package.json`, dotenv
 * or `extends`, afresh on each call so edits take effect; an exported function
 * gives what it returns.
 *
 * @throws When the file fails to import, explaining what Node's type
 * stripping accepts.
 */
export async function importConfigFile(
  root: string,
  file: string,
): Promise<unknown> {
  const { layers = [] } = await loadConfig({
    cwd: root,
    configFile: file,
    rcFile: false,
    globalRc: false,
    packageJson: false,
    dotenv: false,
    envName: false,
    extend: false,
    giget: false,
    import: importNatively,
  });

  return layers.find(({ configFile }) => configFile !== undefined)?.config;
}
