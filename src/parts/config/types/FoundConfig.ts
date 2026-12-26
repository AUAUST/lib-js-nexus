/**
 * A project's root with what its config file exports, a function's result in its
 * place, or without a file, what the loader's caller made of its absence.
 */
export type FoundConfig<Missing> =
  | {
      readonly root: string;
      readonly file: string;
      readonly input: unknown;
    }
  | {
      readonly root: string;
      readonly file: undefined;
      readonly input: Missing;
    };
