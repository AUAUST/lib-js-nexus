/**
 * What gives options a value.
 */
export interface OptionSource {
  /**
   * What messages call it, such as the path of a config file.
   */
  readonly name: string;
  /**
   * Whether it states options, or supplies defaults their declarations' own
   * ones still complete.
   */
  readonly kind: "statement" | "default";
  /**
   * The input it gives, in part or whole; `undefined` when it gives none.
   */
  readonly value: unknown;
}
