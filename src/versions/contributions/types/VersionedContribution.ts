/**
 * What a package contributes to a place from the place's second version on.
 */
export interface VersionedContribution<Entry> {
  /**
   * The version of this wrapper's own format.
   *
   * @default "1.0"
   */
  readonly format?: string | undefined;
  /**
   * The version of the place's contract the entries are written for.
   *
   * @default "1.0"
   */
  readonly version?: string | undefined;
  /**
   * Entry fields, as `hooks.matcher`, whose reader must know them or refuse
   * the contribution.
   *
   * @default none
   */
  readonly essential?: readonly string[] | undefined;
  readonly entries: readonly Entry[];
}
