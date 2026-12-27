import type { FormSource, Upgrade } from "#versions/forms";

/**
 * The form a slot's entries had before a breaking change.
 */
export interface FormerForm<Value = unknown> {
  /**
   * Reads the entry as it was written then. {@link FormSource} tells which
   * losses go unnamed.
   */
  readonly entry: FormSource<Value>;
  /**
   * Gives the entry in the next form, or the fact it lacks. Nothing reports
   * a field it leaves out.
   *
   * @throws {Error} To refuse the entry, blaming the slot's owner.
   */
  upgrade(entry: Value): Upgrade;
}
