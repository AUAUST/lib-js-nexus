import { entries, fromEntries, getOwn } from "@auaust/toolkit/object";

import { createFinding } from "#parts/options/utils/createFinding.ts";
import { indexOptionNames } from "#parts/options/utils/indexOptionNames.ts";
import { renderOptionPath } from "#parts/options/utils/renderOptionPath.ts";
import { createRenamedFinding } from "#versions/names";
import type {
  DeclarationEntries,
  Finding,
  OptionPath,
} from "#parts/options/types";

/**
 * Puts what `value` states under former keys of `declarations` under their
 * current ones, refusing an option stated by two of its names.
 */
export function restoreNames(
  declarations: DeclarationEntries,
  value: Readonly<Record<string, unknown>>,
  path: OptionPath,
  source: string,
): {
  readonly value: Readonly<Record<string, unknown>>;
  readonly findings: readonly Finding[];
} {
  const { currentNames } = indexOptionNames(declarations);
  const findings: Finding[] = [];
  const stated = new Map<string, string>();

  const restored = entries(value).flatMap(([key, member]) => {
    const name = currentNames.get(key);

    if (name === undefined) {
      return stated.has(key) ? [] : [[key, member] as const];
    }

    if (member === undefined) {
      return [];
    }

    const option = [...path, name];

    const other = getOwn(value, name) === undefined ? stated.get(name) : name;

    if (other !== undefined) {
      findings.push(
        createFinding(
          "invalid",
          source,
          option,
          `is stated twice, as "${other}" and its former name "${key}"`,
        ),
      );

      return [];
    }

    stated.set(name, key);

    findings.push({
      ...createRenamedFinding({
        source,
        subject: "option",
        former: renderOptionPath([...path, key]),
        current: renderOptionPath(option),
      }),
      option,
    });

    return [[name, member] as const];
  });

  return { value: fromEntries(restored), findings };
}
