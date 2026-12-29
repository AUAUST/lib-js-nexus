import {
  isArray,
  isBoolean,
  isNumber,
  isPlainObject,
  isString,
} from "@auaust/toolkit";
import { entries } from "@auaust/toolkit/object";

import type { EntryShape } from "#parts/extensions/types";
import type { Contribution } from "#versions/contributions";

function findNonData(value: unknown, path = ""): string | undefined {
  if (value == null || isString(value) || isBoolean(value) || isNumber(value)) {
    return;
  }

  if (!isArray(value) && !isPlainObject(value)) {
    return path;
  }

  for (const [key, nested] of entries(value)) {
    const found = findNonData(nested, path === "" ? key : `${path}.${key}`);

    if (found !== undefined) {
      return found;
    }
  }
}

/**
 * Reads what a package states for a slot, adding to `findings` what is
 * no plain data.
 */
export function readPayload(
  stated: unknown,
  label: string,
  findings: string[],
): Contribution<EntryShape> {
  if (!isArray(stated) && !isPlainObject(stated)) {
    findings.push(
      `${label} must be a list, or an object stating a version and \`entries\``,
    );

    return [];
  }

  const invalid = findNonData(stated);

  if (invalid !== undefined) {
    findings.push(`${label} holds "${invalid}", which is not plain data`);
  }

  // @debt a payload is only known to be plain data until its slot reads it, so its type is asserted
  return stated as Contribution<EntryShape>;
}
