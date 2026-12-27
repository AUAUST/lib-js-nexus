/**
 * What every finding states, whatever it is about.
 */
export interface SharedFinding {
  /**
   * Identifies the finding from one load to the next, whatever the versions.
   */
  readonly key: string;
  readonly kind: string;
  readonly severity: "refusal" | "warning" | "notice";
  /**
   * The name of what states the thing it is about.
   */
  readonly source: string;
  readonly reason: string;
  /**
   * The whole finding in one sentence, for a host printing it as is.
   */
  readonly message: string;
}
