import type { Form } from "#versions/forms/types/Form.ts";
import type { Upgrade } from "#versions/forms/types/Upgrade.ts";

/**
 * A form a contract gave its values before a breaking change.
 */
export interface FormerForm<Value> extends Form<Value> {
  /**
   * Gives the value in the next form, never changing the one received, or
   * the fact it lacks.
   *
   * @param path - The keys leading to the value, if its reader knows them.
   * @throws {Error} To refuse the value, blaming the contract's owner.
   */
  upgrade(value: Value, path: readonly string[]): Upgrade;
}
