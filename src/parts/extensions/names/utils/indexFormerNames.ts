import type { NameHolder } from "#parts/extensions/names/types";

/**
 * Indexes the current name of each former one, reporting those a second
 * holder goes or went by.
 */
export function indexFormerNames(holders: readonly NameHolder[]): {
  readonly currentNames: ReadonlyMap<string, string>;
  readonly disputes: readonly string[];
} {
  const named = new Map(holders.map((holder) => [holder.name, holder]));
  const claimed = new Map<string, NameHolder>();
  const disputes: string[] = [];

  for (const holder of holders) {
    for (const former of holder.formerNames ?? []) {
      if (former === holder.name) {
        continue;
      }

      const current = named.get(former);
      const claimant = claimed.get(former);

      if (current !== undefined) {
        disputes.push(
          `"${former}" is the name of ${current.label} and a former name of ${holder.label}`,
        );
      } else if (claimant === undefined) {
        claimed.set(former, holder);
      } else if (claimant.name !== holder.name) {
        disputes.push(
          `"${former}" is a former name of both ${claimant.label} and ${holder.label}`,
        );
      }
    }
  }

  return {
    currentNames: new Map(
      [...claimed].map(([former, { name }]) => [former, name]),
    ),
    disputes,
  };
}
