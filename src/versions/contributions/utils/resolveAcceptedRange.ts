import { parseVersion } from "#versions/contributions/utils/parseVersion.ts";
import { ContractError } from "#versions/forms";
import type { Contract, Version } from "#versions/contributions/types";

/**
 * Resolves the oldest breaking version a place reads and its current version.
 *
 * @throws {ContractError} When the version is malformed, or lower than the
 * former forms make it.
 */
export function resolveAcceptedRange({
  place,
  owner,
  version,
  former = [],
}: Contract<unknown>): { readonly oldest: number; readonly current: Version } {
  const current = parseVersion(version);

  if (current === undefined) {
    throw new ContractError(
      `${owner.name} states no "<breaking>.<additive>" version for \`${place}\`: ${version}`,
    );
  }

  const oldest = current.breaking - former.length;

  if (oldest < 1) {
    throw new ContractError(
      `${owner.name} states version ${version} for \`${place}\`, lower than its ${String(former.length)} former forms make it`,
    );
  }

  return { oldest, current };
}
