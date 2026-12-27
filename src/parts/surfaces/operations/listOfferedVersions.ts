import { readdir } from "node:fs/promises";
import { join } from "node:path";
import process from "node:process";

import { isPlainObject, keys } from "@auaust/toolkit/object";

import { locateExport } from "#parts/surfaces/operations/locateExport.ts";
import { listImportConditions } from "#parts/surfaces/utils/listImportConditions.ts";
import { resolveExport } from "#parts/surfaces/utils/resolveExport.ts";
import type { InstalledPackage } from "#parts/surfaces/types";

function readVersion(text: string, start: string): number | undefined {
  const digits = text.startsWith(start)
    ? /^[1-9]\d*/u.exec(text.slice(start.length))
    : null;

  return digits === null ? undefined : Number(digits[0]);
}

async function listPatternFiles(
  { directory, exports }: InstalledPackage,
  prefix: string,
): Promise<readonly (number | undefined)[]> {
  const resolved = resolveExport(
    exports,
    `${prefix}*`,
    listImportConditions(process.features),
  );

  const [before = ""] = resolved?.target.split("*") ?? [];
  const nameStart = before.lastIndexOf("/") + 1;

  const names = await readdir(
    join(directory, before.slice(0, nameStart)),
  ).catch(() => []);

  return names.map((name) => readVersion(name, before.slice(nameStart)));
}

/**
 * The versions of `surface` an installed package offers, ascending, those its
 * `exports` gives through a pattern included.
 */
export async function listOfferedVersions(
  installed: InstalledPackage,
  surface: string,
): Promise<readonly number[]> {
  const { exports } = installed;
  const prefix = `./${surface}/v`;

  const named = isPlainObject(exports)
    ? keys(exports).map((key) => {
        return readVersion(key, key.slice(0, key.lastIndexOf("/v") + 2));
      })
    : [];

  const candidates = new Set(
    [...named, ...(await listPatternFiles(installed, prefix))].filter(
      (version) => version !== undefined,
    ),
  );

  const offered = await Promise.all(
    [...candidates].map(async (version) => {
      const located = await locateExport(installed, `${prefix}${version}`);

      return located === undefined ? [] : [version];
    }),
  );

  return offered.flat().toSorted((first, second) => first - second);
}
