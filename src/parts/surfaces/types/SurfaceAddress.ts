/**
 * What the name of a versioned entry states.
 */
export interface SurfaceAddress {
  readonly entry: string;
  /**
   * The name of the package offering it.
   */
  readonly name: string;
  readonly surface: string;
  readonly version: number;
}
