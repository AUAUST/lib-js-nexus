/**
 * Something the registry met in an extension and ignores.
 */
export interface RegistryFinding {
  /**
   * Identifies the finding from one load to the next, whatever the versions.
   */
  readonly key: string;
  /**
   * `unread` for a key of a package's export, `undeclared` for a field of a
   * slot's declaration.
   */
  readonly kind: "unread" | "undeclared";
  readonly severity: "warning";
  /**
   * Name of the extension stating it.
   */
  readonly source: string;
  readonly reason: string;
  /**
   * The whole finding in one sentence, for a host printing it as is.
   */
  readonly message: string;
}
