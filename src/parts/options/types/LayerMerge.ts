import type { ValueMerge } from "#parts/options/types/ValueMerge.ts";

/**
 * How the sources of an option combine: `object` and `record` merge each key by
 * its own rule, `reference` by the rule of what it refers to.
 */
export type LayerMerge =
  | ValueMerge
  | {
      readonly kind: "object";
      readonly entries: Readonly<Record<string, LayerMerge>>;
      /**
       * Whether the option's own default lies under what default sources set
       * when no statement sets the option.
       */
      readonly defaulted: boolean;
    }
  | { readonly kind: "record"; readonly value: LayerMerge }
  | { readonly kind: "reference"; target(): LayerMerge };
