import type { Refusal } from "#parts/surfaces/types/Refusal.ts";

/**
 * The functions asked of an entry, or why they cannot be had.
 */
export type Opening<Functions> =
  | { readonly functions: Functions; readonly refusal?: undefined }
  | { readonly functions?: undefined; readonly refusal: Refusal };
