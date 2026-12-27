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
  Standing,
  UpgradedSource,
} from "#parts/options/types";

/**
 * An issue with the whole value it was found in.
 */
interface LocatedIssue {
  readonly issue: OptionIssue;
  readonly value: unknown;
}

function isSameOption(combined: OptionPath, own: OptionPath): boolean {
  return combined.length === own.length && isUnderPath(combined, own);
}

/**
 * Whether both refuse unknown keys of one object, of which a schema names
 * only the first.
 */
function isSameObject(combined: OptionIssue, own: OptionIssue): boolean {
  return (
    combined.isUnknownKey &&
    own.isUnknownKey &&
    isSameOption(combined.path.slice(0, -1), own.path.slice(0, -1))
  );
}

/**
 * Whether two issues concern one item, which combining sources moves in its list,
 * out of the adjustment adding it included.
 */
function isSameItem(combined: LocatedIssue, own: LocatedIssue): boolean {
  return (
    isUnderPath(combined.issue.path, own.issue.path.slice(0, -2)) &&
    Object.is(
      getAtPath(combined.value, combined.issue.path),
      getAtPath(own.value, own.issue.path),
    )
  );
}

function isCausedBy(
  combined: LocatedIssue,
  own: LocatedIssue,
  standing: Standing,
): boolean {
  const isSame = isSameOption(combined.issue.path, own.issue.path);

  switch (standing) {
    case "whole": {
      return isSame || isSameObject(combined.issue, own.issue);
    }

    case "combined": {
      return (
        combined.issue.message === own.issue.message &&
        (isSame || isSameItem(combined, own))
      );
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
    sources: readonly UpgradedSource[];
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
    const higher = sources.slice(0, index).map(({ counted }) => counted);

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
        return isCausedBy(
          { issue: other, value: combined },
          { issue, value },
          standing,
        );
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
    .map(({ path, message, isUnknownKey }) => {
      return createFinding(
        "invalid",
        locate(path),
        [...root, ...path],
        !isUnknownKey && getAtPath(combined, path) === undefined
          ? "is required"
          : `is invalid: ${message}`,
      );
    });

  return [...uniqueBy([...stated, ...others], ({ key }) => key)];
}
