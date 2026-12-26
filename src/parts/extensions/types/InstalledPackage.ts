import type { ModuleEntry } from "#parts/extensions/types/ModuleEntry.ts";

/**
 * A package installed in a project.
 */
export interface InstalledPackage {
  /**
   * URL of the package's root, slash-terminated.
   */
  readonly root: string;
  /**
   * The module the package exports at a subpath, without `./`; `undefined` when
   * it exports no file there.
   */
  locate(path: string): Promise<ModuleEntry | undefined>;
}
