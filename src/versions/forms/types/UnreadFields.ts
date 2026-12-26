import type { FieldPath } from "#versions/forms/types/FieldPath.ts";

/**
 * The fields of a value its reader leaves out.
 */
export interface UnreadFields {
  /**
   * Those the form the value was written in does not know.
   */
  readonly unknown: readonly FieldPath[];
  /**
   * Those an upgrade left that a later form does not know.
   */
  readonly lost: readonly FieldPath[];
}
