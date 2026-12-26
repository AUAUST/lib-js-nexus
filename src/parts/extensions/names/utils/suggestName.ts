import { findClosestName } from "#parts/extensions/names/utils/findClosestName.ts";
import { formatSuggestion } from "#parts/extensions/names/utils/formatSuggestion.ts";

/**
 * Ends an error on the unknown `name` with the one of `known` it likely means.
 */
export function suggestName(name: string, known: readonly string[]): string {
  return formatSuggestion(findClosestName(name, known));
}
