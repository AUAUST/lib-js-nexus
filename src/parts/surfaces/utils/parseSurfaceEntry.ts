import type { SurfaceAddress } from "#parts/surfaces/types";

/**
 * Reads `<package>/<surface>/v<N>`, versions starting at 1.
 *
 * @throws {Error} `entry` is written otherwise.
 */
export function parseSurfaceEntry(entry: string): SurfaceAddress {
  const [
    ,
    name,
    surface,
    version,
  ] = /^((?:@[^/]+\/)?[^@/][^/]*)\/(.+)\/v([1-9]\d*)$/u.exec(entry) ?? [];

  if (name === undefined || surface === undefined || version === undefined) {
    throw new Error(
      `"${entry}" is no versioned entry, written <package>/<surface>/v<N>`,
    );
  }

  return {
    entry,
    name,
    surface,
    version: Number(version),
  };
}
