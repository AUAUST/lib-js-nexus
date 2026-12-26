import { getOwn } from "@auaust/toolkit/object";

import { takeFormerNames } from "#parts/extensions/names";
import { listSlotDeclarations } from "#parts/extensions/utils/listSlotDeclarations.ts";
import { readSlot } from "#parts/extensions/utils/readSlot.ts";
import {
  checkSamples as checkContractSamples,
  type Contribution,
} from "#versions/contributions";
import type { ExtensionShape } from "#parts/extensions/types";

/**
 * Checks that a slot reads each version it accepts and names what it does not
 * know, for its owner's tests. An upgrade stopping for a fact it lacks passes.
 *
 * @param extension - The slot's owner.
 * @param slot - The slot's name.
 * @param samples - Contributions as packages wrote them, one or more per breaking
 * version accepted, never edited once published.
 * @returns What fails, one sentence each; none when every sample reads whole.
 * @throws {Error} When `extension` owns no such slot, or declares it wrongly
 * or without versions.
 */
export function checkSamples(
  extension: ExtensionShape,
  slot: string,
  samples: readonly Contribution<unknown>[],
): readonly string[] {
  const declaration = getOwn(
    Object.fromEntries(listSlotDeclarations([extension])),
    slot,
  );

  if (declaration === undefined) {
    throw new Error(`${extension.name} owns no slot "${slot}"`);
  }

  const findings: string[] = [];
  const { contract } = readSlot(slot, extension, declaration, findings);

  if (findings.length > 0) {
    throw new Error(findings.join("\n"));
  }

  if (contract === undefined) {
    throw new Error(
      `Slot "${slot}" of ${extension.name} takes functions or modules, which carry no version to sample`,
    );
  }

  // @debt taking a field from the entries keeps a sample's shape, which the types do not follow
  const read = samples.map((sample) => {
    return takeFormerNames(sample).contributed as Contribution<unknown>;
  });

  return checkContractSamples(contract, read);
}
