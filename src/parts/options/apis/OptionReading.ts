import type { OptionOrigin, OptionPath } from "#parts/options/types";

/**
 * An option as its sources set it.
 */
export interface OptionReading<Input, Output, Context> {
  /**
   * What the sources give together, valid, no declared default applied.
   */
  readonly input: Input;
  /**
   * The option's value, computed at each call.
   *
   * @throws When the input fails a check depending on `context`, or a required
   * value is missing.
   */
  resolve(context: Context): Output;
  /**
   * The highest source setting the value at `path`, one of its ancestors
   * or a value under it.
   *
   * @param path - The keys leading there from the option read.
   * @param item - An item of the list at `path`, to find the source placing it.
   */
  origin(path: OptionPath, item?: string): OptionOrigin;
}
