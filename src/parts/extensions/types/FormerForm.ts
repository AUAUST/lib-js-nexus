import type { FormSource, Upgrade } from "#versions/forms";

/**
 * The form a slot's entries had before a breaking change.
 */
export interface FormerForm<Value = unknown> {
  readonly entry: FormSource<Value>;
  /**
   * Gives the entry in the next form, or the fact it lacks. Nothing reports
   * a field it leaves out.
   */
  upgrade(entry: Value): Upgrade;
}
