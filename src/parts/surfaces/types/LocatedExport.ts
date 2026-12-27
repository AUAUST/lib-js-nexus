/**
 * The module a package's `exports` gives for one of its paths.
 */
export interface LocatedExport {
  readonly url: URL;
  /**
   * Whether its file exists.
   */
  readonly present: boolean;
}
