import { isString } from "@auaust/toolkit/string";

import type { Version } from "#versions/contributions/types";

/**
 * Parses `<breaking>.<additive>`, breaking versions starting at 1; `undefined`
 * for anything else.
 */
export function parseVersion(text: unknown): Version | undefined {
  if (!isString(text)) {
    return;
  }

  const match = /^(?<breaking>[1-9]\d*)\.(?<additive>0|[1-9]\d*)$/u.exec(text);

  if (match === null) {
    return;
  }

  return { breaking: Number(match[1]), additive: Number(match[2]) };
}
