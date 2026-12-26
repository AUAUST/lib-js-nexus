/**
 * A contract its owner declares in a way nothing can be read by.
 */
export class ContractError extends TypeError {
  public override readonly name = "ContractError";
}
