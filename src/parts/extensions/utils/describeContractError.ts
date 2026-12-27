import { renderPackage } from "#versions/contributions";
import { ContractError } from "#versions/forms";
import type { DeclaredSlot } from "#parts/extensions/types";

/**
 * Says what makes a slot unreadable.
 *
 * @throws `error`, when it is not about the slot's contract.
 */
export function describeContractError(
  {
    slot,
    owner,
    package: contractOwner,
  }: Pick<
    DeclaredSlot<{ readonly name: string }>,
    "slot" | "owner" | "package"
  >,
  error: unknown,
): string {
  if (!(error instanceof ContractError)) {
    throw error;
  }

  const ownership = contractOwner === undefined
    ? ""
    : `, its contract owned by ${renderPackage(contractOwner)}`;

  return `Slot "${slot}" of ${owner.name} cannot be read${ownership}: ${error.message}`;
}
