import type { SharedFinding } from "#versions/contributions";

/**
 * A former name a config or an extension still writes, read as the current one.
 */
export interface RenamedFinding extends SharedFinding {
  readonly kind: "renamed";
  readonly severity: "notice";
  /**
   * Where the name is written: the extension writing it, or the statement of
   * the project's config.
   */
  readonly source: string;
  /**
   * The name as written.
   */
  readonly former: string;
  /**
   * The name to write instead.
   */
  readonly current: string;
}
