import type { Form } from "#versions/forms/types/Form.ts";
import type { FormerForm } from "#versions/forms/types/FormerForm.ts";

/**
 * Every form a contract still reads.
 */
export interface Forms<Value> {
  readonly current: Form<Value>;
  /**
   * The former forms, oldest first, each upgrading to the one after it and the
   * last to the current one.
   *
   * @default none
   */
  readonly former?: readonly FormerForm<unknown>[] | undefined;
}
