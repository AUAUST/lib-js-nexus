import { fileURLToPath } from "node:url";

import { pick } from "@auaust/toolkit/object";

import { findInstalledPackage } from "#parts/surfaces/operations/findInstalledPackage.ts";
import { listOfferedVersions } from "#parts/surfaces/operations/listOfferedVersions.ts";
import { locateExport } from "#parts/surfaces/operations/locateExport.ts";
import { createRefusal } from "#parts/surfaces/utils/createRefusal.ts";
import { listMissingFunctions } from "#parts/surfaces/utils/listMissingFunctions.ts";
import { parseSurfaceEntry } from "#parts/surfaces/utils/parseSurfaceEntry.ts";
import { refuseVersion } from "#parts/surfaces/utils/refuseVersion.ts";
import type { SurfaceOpener } from "#parts/surfaces/apis";
import type {
  FunctionName,
  Opening,
  SurfaceEntry,
} from "#parts/surfaces/types";

function holdsFunctions<Module, Name extends keyof Module>(
  functions: object,
  names: readonly Name[],
): functions is Pick<Module, Name> {
  return listMissingFunctions(functions, names).length === 0;
}

/**
 * Opens entries of the packages installed in the project at
 * `root`, `Entries` giving the module of each entry by its name:
 * `{ "tool/issues/v1": typeof import("tool/issues/v1") }`.
 */
export function createSurfaceOpener<Entries extends object>({
  root,
}: {
  /**
   * The directory of the project whose packages are opened.
   */
  readonly root: string;
}): SurfaceOpener<Entries> {
  async function open<
    Entry extends SurfaceEntry<Entries>,
    Name extends FunctionName<Entries[Entry]>,
  >(
    entry: Entry,
    names: readonly Name[],
  ): Promise<Opening<Pick<Entries[Entry], Name>>> {
    const address = parseSurfaceEntry(entry);
    const { name, surface, version } = address;

    const installed = await findInstalledPackage(root, name);

    if (installed === undefined) {
      return {
        refusal: {
          kind: "absent",
          entry,
          package: { name },
          message: `${name} is not installed in ${root}: install it`,
        },
      };
    }

    const path = `${surface}/v${version}`;

    const located = await locateExport(installed, `./${path}`);

    if (located === undefined) {
      const offered = await listOfferedVersions(installed, surface);

      return { refusal: refuseVersion(address, installed, offered) };
    }

    const { url, present } = located;

    if (!present) {
      return {
        refusal: createRefusal("broken", address, installed, {
          fault: `lists ${path}, whose file ${fileURLToPath(url)} is missing`,
          remedy: "reinstall it",
        }),
      };
    }

    const module: object = await import(url.href);

    const functions: object = pick(module, ...names);

    if (!holdsFunctions<Entries[Entry], Name>(functions, names)) {
      const missing = listMissingFunctions(module, names);

      return {
        refusal: createRefusal("incomplete", address, installed, {
          fault: `lacks ${missing.map(String).join(", ")} in ${path}`,
          remedy: `update ${name}`,
        }),
      };
    }

    return { functions };
  }

  return { open };
}
