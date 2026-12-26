import { ContractError } from "#versions/forms";

/**
 * Says what makes a slot unreadable.
 *
 * @throws `error`, when it is not about the slot's contract.
 */
export function describeContractError(
  slot: string,
  owner: { readonly name: string },
  error: unknown,
): string {
  if (!(error instanceof ContractError)) {
    throw error;
  }

  return `Slot "${slot}" of ${owner.name} cannot be read: ${error.message}`;
}
