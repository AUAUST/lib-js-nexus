import type { GenericSchema } from "valibot";

import { uniqueBy } from "@auaust/toolkit/iterable";

import { checkInput } from "#parts/options/utils/checkInput.ts";
import { createFinding } from "#parts/options/utils/createFinding.ts";
import { getAtPath } from "#parts/options/utils/getAtPath.ts";
import { isUnderPath } from "#parts/options/utils/isUnderPath.ts";
import { judgeStanding } from "#parts/options/utils/judgeStanding.ts";
import type {
  Finding,
  LayerMerge,
  OptionIssue,
  OptionPath,
  OptionSource,
  Standing,
} from "#parts/options/types";

function isSameOption(combined: OptionIssue, own: OptionIssue): boolean {
  return (
    combined.path.length === own.path.length &&
    isUnderPath(combined.path, own.path)
  );
}

/**
 * Whether two issues concern one item, which combining sources moves in its list.
 */
function isSameItem(combined: OptionIssue, own: OptionIssue): boolean {
  return (
    combined.message === own.message &&
    isUnderPath(combined.path, own.path.slice(0, -1))
  );
}

function isCausedBy(
  combined: OptionIssue,
  own: OptionIssue,
  standing: Standing,
): boolean {
  switch (standing) {
    case "whole": {
      return isSameOption(combined, own);
    }
    case "combined": {
      return isSameItem(combined, own);
    }
    case "absent":
    case "hidden": {
      return false;
    }
  }
}

/**
 * The invalid values of `sources`, those a higher one hides as warnings, and the
 * values `refused` finds missing once they combine.
 */
export function findMistakes(
  refused: readonly OptionIssue[],
  {
    schema,
    merge,
    combined,
    sources,
    root,
    locate,
  }: {
    schema: GenericSchema;
    merge: LayerMerge;
    combined: unknown;
    sources: readonly OptionSource[];
    root: OptionPath;
    /**
     * Names the source setting what a path under `root` leads to.
     */
    locate(path: OptionPath): string;
  },
): readonly Finding[] {
  const explained = new Set<OptionIssue>();

  const stated = sources.flatMap(({ name, value }, index) => {
    const own = checkInput(schema, value);
    const higher = sources.slice(0, index).map((source) => source.value);

    return (own.isValid ? [] : own.issues).flatMap((issue) => {
      const { path, message } = issue;
      const standing = judgeStanding(merge, higher, value, path);
      const option = [...root, ...path];

      if (standing === "hidden") {
        return [
          createFinding(
            "overridden",
            name,
            option,
            `is overridden by ${locate(path)}, but invalid: ${message}`,
          ),
        ];
      }

      const caused = refused.filter((other) => {
        return isCausedBy(other, issue, standing);
      });

      for (const other of caused) {
        explained.add(other);
      }

      return caused.length === 0
        ? []
        : [createFinding("invalid", name, option, `is invalid: ${message}`)];
    });
  });

  const others = refused
    .filter((issue) => !explained.has(issue))
    .map(({ path, message }) => {
      return createFinding(
        "invalid",
        locate(path),
        [...root, ...path],
        getAtPath(combined, path) === undefined
          ? "is required"
          : `is invalid: ${message}`,
      );
    });

  return [...uniqueBy([...stated, ...others], ({ key }) => key)];
}
