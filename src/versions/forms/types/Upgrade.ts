import type { MissingFact } from "#versions/forms/types/MissingFact.ts";

/**
 * What an upgrade gives: the value in the next form, or the fact it lacks.
 */
export type Upgrade =
  | { readonly value: unknown }
  | { readonly lacks: MissingFact };
