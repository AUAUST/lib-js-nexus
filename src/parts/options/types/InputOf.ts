import type { Declaration } from "#parts/options/ports";

/**
 * The input `Source` declares; `never` when `Source` is no declaration.
 */
export type InputOf<Source> = Source extends Declaration<
  infer Input,
  unknown,
  never
>
  ? Input
  : never;
