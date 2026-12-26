import type { FoundConfig } from "#parts/config/types";

/**
 * Loads one tool's config, returning the same value for a project root until it
 * is refreshed or falls out of the bounded cache.
 */
export interface ConfigLoader<Missing = undefined> {
  /**
   * Loads the config of the project holding `start`, an absolute path.
   *
   * @throws When a directory holds several config files of the tool, the file
   * fails to import, or `searchParents` is `true` without a `createRootCheck`.
   */
  load(
    start: string,
    options?: {
      /**
       * Whether to climb from `start` to the project root; `false` takes
       * `start` as the root.
       *
       * @default whether the loader has a `createRootCheck`
       */
      searchParents?: boolean | undefined;
    },
  ): Promise<FoundConfig<Missing>>;
  /**
   * Drops the config of `root`, so the next load finds and imports its file
   * again. Only that file is read afresh: a module it imports keeps the content,
   * or the error, it first gave until the process restarts.
   */
  refresh(root: string): void;
}
