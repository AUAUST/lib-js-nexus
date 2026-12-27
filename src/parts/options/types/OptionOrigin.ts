import type { OptionSource } from "#parts/options/types/OptionSource.ts";

/**
 * What sets an option's value: a source, or the option's declaration.
 */
export type OptionOrigin =
  | {
      readonly kind: OptionSource["kind"];
      /**
       * The name of the source.
       */
      readonly source: string;
    }
  | { readonly kind: "declaration" };
