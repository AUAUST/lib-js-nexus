import type { SharedFinding } from "#versions/contributions";

/**
 * Something the registry met in an extension and ignores.
 */
export interface RegistryFinding extends SharedFinding {
  /**
   * `unread` for a key of a package's export, `undeclared` for a field of a
   * slot's declaration.
   */
  readonly kind: "unread" | "undeclared";
  readonly severity: "warning";
}
