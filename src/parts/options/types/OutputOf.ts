import type { Declaration } from "#parts/options/ports";

/**
 * The value `Source` resolves to; `never` when `Source` is no declaration.
 */
export type OutputOf<Source> = Source extends Declaration<
  unknown,
  infer Output,
  never
>
  ? Output
  : never;
