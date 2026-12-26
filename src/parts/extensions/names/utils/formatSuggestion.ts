/**
 * Ends an error on an unknown name with the one it likely means, if any.
 */
export function formatSuggestion(closest: string | undefined): string {
  return closest === undefined ? "" : `; did you mean "${closest}"?`;
}
