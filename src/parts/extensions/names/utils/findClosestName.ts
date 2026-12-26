import { closestMatch } from "leven";

/**
 * The one of `known` that `name` likely misspells, if any.
 */
export function findClosestName(
  name: string,
  known: readonly string[],
): string | undefined {
  return closestMatch(name, known, {
    maxDistance: Math.floor(name.length * 0.4),
  });
}
