import { isArray } from "@auaust/toolkit";
import { entries, hasOwn, isPlainObject, keys } from "@auaust/toolkit/object";
import { isString } from "@auaust/toolkit/string";

import type { ResolvedExport } from "#parts/surfaces/types";

const refusedSegments: ReadonlySet<string> = new Set([
  ".",
  "..",
  "node_modules",
]);

function staysInside(target: string): boolean {
  const [start, ...segments] = target.split("/");

  return (
    start === "." && !segments.some((segment) => refusedSegments.has(segment))
  );
}

function resolveTarget(
  target: unknown,
  conditions: ReadonlySet<string>,
  matched: string | undefined,
): string | null | undefined {
  if (isString(target)) {
    const file = matched === undefined
      ? target
      : target.replaceAll("*", () => matched);

    return staysInside(file) ? file : null;
  }

  if (isArray(target)) {
    const resolved = target.map((item) => {
      return resolveTarget(item, conditions, matched);
    });

    return resolved.find(isString) ?? resolved.at(-1);
  }

  if (!isPlainObject(target)) {
    return null;
  }

  for (const [condition, nested] of entries(target)) {
    if (!(condition === "default" || conditions.has(condition))) {
      continue;
    }

    const resolved = resolveTarget(nested, conditions, matched);

    if (resolved !== undefined) {
      return resolved;
    }
  }
}

function matchPattern(pattern: string, path: string): string | undefined {
  const [start = "", end, ...others] = pattern.split("*");

  if (
    end !== undefined &&
    others.length === 0 &&
    path.length >= pattern.length &&
    path.startsWith(start) &&
    path.endsWith(end)
  ) {
    return path.slice(start.length, path.length - end.length);
  }
}

function comparePatterns(first: string, second: string): number {
  return (
    second.indexOf("*") - first.indexOf("*") || second.length - first.length
  );
}

// @debt repeats Node's own rules for `exports`, wrong once they change; a maintained resolver such as `resolve.exports` could own them

/**
 * The file a package's `exports` gives for `path` under `conditions`, as Node
 * resolves it; `undefined` when the package does not offer the path.
 */
export function resolveExport(
  exports: unknown,
  path: string,
  conditions: ReadonlySet<string>,
): ResolvedExport | undefined {
  if (!isPlainObject(exports)) {
    return;
  }

  const named = !path.includes("*") && hasOwn(exports, path);

  const key = named
    ? path
    : keys(exports)
        .filter((pattern) => matchPattern(pattern, path) !== undefined)
        .toSorted(comparePatterns)[0];

  if (key === undefined) {
    return;
  }

  const target = resolveTarget(
    exports[key],
    conditions,
    named ? undefined : matchPattern(key, path),
  );

  return isString(target) ? { target, named } : undefined;
}
