/**
 * Something referred to by a name, which it may change.
 */
export interface Renamable {
  /**
   * The names it had, by which references still reach it.
   */
  readonly formerNames?: readonly string[];
}
