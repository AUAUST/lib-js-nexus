/**
 * Whether each of `items` can have, by `matches`, a counterpart of its own among
 * `others`, in any order.
 */
export function matchesEach(
  items: readonly unknown[],
  others: readonly unknown[],
  matches: (item: unknown, other: unknown) => boolean,
): boolean {
  const placed = new Map<number, unknown>();

  function place(item: unknown, tried: Set<number>): boolean {
    return others.some((other, position) => {
      if (tried.has(position) || !matches(item, other)) {
        return false;
      }

      tried.add(position);

      if (placed.has(position) && !place(placed.get(position), tried)) {
        return false;
      }

      placed.set(position, item);

      return true;
    });
  }

  return items.every((item) => place(item, new Set()));
}
