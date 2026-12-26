/**
 * A contract's version, written `<breaking>.<additive>`.
 */
export interface Version {
  /**
   * Alone decides whether a contribution is read, upgraded or refused.
   */
  readonly breaking: number;
  /**
   * Only tells how much newer a contribution is.
   */
  readonly additive: number;
}
