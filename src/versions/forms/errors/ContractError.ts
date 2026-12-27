/**
 * A contract its owner declares in a way nothing can be read by; an instance
 * from another installed copy of nexus is one of this class too.
 */
export class ContractError extends TypeError {
  public override readonly name = "ContractError";

  public static [Symbol.hasInstance](value: unknown): value is ContractError {
    return (
      super[Symbol.hasInstance](value) ||
      (this === ContractError &&
        value instanceof TypeError &&
        value.name === "ContractError")
    );
  }
}
