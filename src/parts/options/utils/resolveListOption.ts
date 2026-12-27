import { difference, isNonEmptyArray } from "@auaust/toolkit/array";

import { isListAdjustment } from "#parts/options/utils/isListAdjustment.ts";
import { reportFinding } from "#parts/options/utils/reportFinding.ts";
import { toListItems } from "#parts/options/utils/toListItems.ts";
import type {
  ListOption,
  ListWarnings,
  ManagedListOption,
} from "#parts/options/types";

function findDuplicates<Item extends string>(items: readonly Item[]): Item[] {
  const seen = new Set<Item>();
  const duplicates = new Set<Item>();

  for (const item of items) {
    if (seen.has(item)) {
      duplicates.add(item);
    }

    seen.add(item);
  }

  return [...duplicates];
}

function warnDuplicates<Item extends string>(
  items: readonly Item[],
  warnings: ListWarnings,
): readonly Item[] {
  const duplicates = findDuplicates(items);

  if (isNonEmptyArray(duplicates)) {
    reportFinding(
      warnings,
      "duplicated",
      `lists ${duplicates.join(", ")} more than once`,
    );
  }

  return items;
}

/**
 * The defaults, the option's items, or the defaults it adjusts; reports through
 * `warnings` duplicated items and excluded items the defaults lack.
 */
export function resolveListOption<Item extends string>(
  option: ListOption<Item> | undefined,
  defaults: () => readonly Item[],
  warnings: ListWarnings,
): readonly Item[];
export function resolveListOption<Item extends string>(
  option: ManagedListOption<Item> | undefined,
  defaults: () => readonly Item[],
  warnings: ListWarnings,
): readonly Item[] | false;
export function resolveListOption<Item extends string>(
  option: ManagedListOption<Item> | undefined,
  defaults: () => readonly Item[],
  warnings: ListWarnings,
): readonly Item[] | false {
  if (option === false) {
    return false;
  }

  if (option === undefined || option === true) {
    return defaults();
  }

  if (!isListAdjustment(option)) {
    return warnDuplicates(toListItems(option), warnings);
  }

  const base = defaults();
  const excluded = toListItems(option.exclude);

  const unmatched = difference(excluded, base);

  if (isNonEmptyArray(unmatched)) {
    reportFinding(
      warnings,
      "unmatched",
      `excludes ${unmatched.join(", ")}, absent from its defaults`,
    );
  }

  return warnDuplicates(
    [
      ...toListItems(option.prepend),
      ...difference(base, excluded),
      ...toListItems(option.append),
    ],
    warnings,
  );
}
