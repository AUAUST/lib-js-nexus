import type { Form } from "#versions/forms/types/Form.ts";
import type { Upgrade } from "#versions/forms/types/Upgrade.ts";

/**
 * A form a contract gave its values before a breaking change.
 */
export interface FormerForm<Value> extends Form<Value> {
  /**
   * Gives the value in the next form, never changing the one received, or
   * the fact it lacks.
   */
  upgrade(value: Value): Upgrade;
}
