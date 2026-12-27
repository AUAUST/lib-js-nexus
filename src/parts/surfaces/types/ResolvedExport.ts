/**
 * What a package's `exports` answers for one of its paths.
 */
export interface ResolvedExport {
  /**
   * The file, relative to the package.
   */
  readonly target: string;
  /**
   * Whether `exports` names the path itself, rather than a pattern holding it.
   */
  readonly named: boolean;
}
