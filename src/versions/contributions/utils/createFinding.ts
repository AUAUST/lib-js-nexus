import { findingSeverities } from "#versions/contributions/constants";
import type {
  Contract,
  Contributor,
  Finding,
  Observation,
  Package,
} from "#versions/contributions/types";

function renderPackage({ name, version }: Package): string {
  return version === undefined ? name : `${name} ${version}`;
}

/**
 * Names the packages and versions an observation concerns.
 */
export function createFinding(
  { place, owner, version: known }: Contract<unknown>,
  { name: source, package: contributor = { name: source } }: Contributor,
  written: string,
  { kind, subject = "", reason, update: side }: Observation,
): Finding {
  const update = side === "owner" ? owner.name : contributor.name;

  const writer = source === contributor.name
    ? renderPackage(contributor)
    : `${source} of ${renderPackage(contributor)}`;

  return {
    key: JSON.stringify([owner.name, place, source, kind, subject]),
    kind,
    severity: findingSeverities[kind],
    place,
    source,
    contributor,
    owner,
    written,
    known,
    update,
    reason,
    message: `${writer} contributes to \`${place}\` of ${renderPackage(owner)}, written for its version ${written} and read at ${known}: ${reason}. Update ${update}.`,
  };
}
