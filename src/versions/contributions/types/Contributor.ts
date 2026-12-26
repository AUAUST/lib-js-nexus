import type { Package } from "#versions/contributions/types/Package.ts";

/**
 * Who contributes to a place, a package possibly holding several.
 */
export interface Contributor {
  /**
   * Tells it from every other contributor, its package's others included.
   */
  readonly name: string;
  /**
   * The package holding it, if one does.
   */
  readonly package?: Package | undefined;
}
