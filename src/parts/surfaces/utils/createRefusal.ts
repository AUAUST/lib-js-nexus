import { renderPackage } from "#versions/contributions";
import type {
  InstalledPackage,
  Refusal,
  RefusalKind,
  SurfaceAddress,
} from "#parts/surfaces/types";

/**
 * The refusal of an entry by the package installed, `fault` completing a sentence
 * on that package and `remedy` telling what to do.
 */
export function createRefusal(
  kind: RefusalKind,
  { entry }: SurfaceAddress,
  { package: owner, directory }: InstalledPackage,
  { fault, remedy }: { readonly fault: string; readonly remedy: string },
): Refusal {
  return {
    kind,
    entry,
    package: owner,
    directory,
    message: `${renderPackage(owner)}, found in ${directory}, ${fault}: ${remedy}`,
  };
}
