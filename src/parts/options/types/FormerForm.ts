import type { OptionPath } from "#parts/options/types/OptionPath.ts";
import type { FormSource, Upgrade } from "#versions/forms";

/**
 * The form an option's value had before a breaking change.
 */
export interface FormerForm<Value = unknown> {
  /**
   * Reads the value as written then, leaving out unknown keys, never refusing
   * them; {@link FormSource} tells which losses go unnamed.
   */
  readonly schema: FormSource<Value>;
  /**
   * Gives the value in the next form, or the fact it lacks.
   *
   * @param path - Where the value stands among the tool's options, to name where
   * a missing fact is stated.
   * @throws {Error} To refuse the value, blaming the tool.
   */
  upgrade(value: Value, path: OptionPath): Upgrade;
}
