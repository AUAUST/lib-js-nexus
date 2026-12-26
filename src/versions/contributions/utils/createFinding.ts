import { findingSeverities } from "#versions/contributions/constants";
import type {
  Contract,
  Finding,
  Observation,
  Package,
} from "#versions/contributions/types";

/**
 * Names the packages and versions an observation concerns.
 */
export function createFinding(
  { place, owner, version: known }: Contract<unknown>,
  contributor: Package,
  written: string,
  { kind, subject = "", reason, update: side }: Observation,
): Finding {
  const update = side === "owner" ? owner.name : contributor.name;

  return {
    key: JSON.stringify([owner.name, place, contributor.name, kind, subject]),
    kind,
    severity: findingSeverities[kind],
    place,
    contributor,
    owner,
    written,
    known,
    update,
    reason,
    message: `${contributor.name} ${contributor.version} contributes to \`${place}\` of ${owner.name} ${owner.version}, written for its version ${written} and read at ${known}: ${reason}. Update ${update}.`,
  };
}
