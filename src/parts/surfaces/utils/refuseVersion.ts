import { createRefusal } from "#parts/surfaces/utils/createRefusal.ts";
import type {
  InstalledPackage,
  Refusal,
  SurfaceAddress,
} from "#parts/surfaces/types";

/**
 * The refusal of an entry a package does not offer, by the versions it does.
 */
export function refuseVersion(
  address: SurfaceAddress,
  installed: InstalledPackage,
  offered: readonly number[],
): Refusal {
  const { surface, version } = address;

  const fault = offered.length === 0
    ? `offers no version of ${surface}, asked for v${version}`
    : `offers ${surface} as ${offered
        .map((other) => {
          return `v${other}`;
        })
        .join(", ")}, asked for v${version}`;

  return offered.some((other) => other > version)
    ? createRefusal("ahead", address, installed, {
        fault,
        remedy: `update the package asking for v${version}`,
      })
    : createRefusal("outdated", address, installed, {
        fault,
        remedy: `update ${installed.package.name}`,
      });
}
