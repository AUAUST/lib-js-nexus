import type { Package } from "#versions/contributions";

/**
 * A package as a project resolves it.
 */
export interface InstalledPackage {
  readonly package: Package;
  /**
   * Where the project finds it, symlinks kept.
   */
  readonly directory: string;
  /**
   * The `exports` of its manifest, as written.
   */
  readonly exports: unknown;
}
