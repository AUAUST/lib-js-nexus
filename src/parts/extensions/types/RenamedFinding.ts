/**
 * A former name a config or an extension still writes, read as the current one.
 */
export interface RenamedFinding {
  /**
   * Identifies the finding from one load to the next, whatever the versions.
   */
  readonly key: string;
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
  readonly reason: string;
  /**
   * The whole finding in one sentence, for a host printing it as is.
   */
  readonly message: string;
}
