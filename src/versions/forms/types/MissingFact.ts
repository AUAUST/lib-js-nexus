/**
 * What an upgrade needs and no former value states.
 */
export interface MissingFact {
  /**
   * The fact, as in `the visibility of "engrenage"`.
   */
  readonly fact: string;
  /**
   * Where to state it, as in `github.repositories.engrenage.visibility`.
   */
  readonly statedIn: string;
}
