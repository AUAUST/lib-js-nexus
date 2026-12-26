/**
 * A package as its manifest names it, or what contributes without one,
 * by its own name.
 */
export interface Package {
  readonly name: string;
  /**
   * Left out when no manifest states one.
   */
  readonly version?: string;
}
