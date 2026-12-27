import type { GenericSchema } from "valibot";

import { uniqueBy } from "@auaust/toolkit/iterable";

import { checkInput } from "#parts/options/utils/checkInput.ts";
import { getAtPath } from "#parts/options/utils/getAtPath.ts";
import { omitAtPath } from "#parts/options/utils/omitAtPath.ts";
import type { OptionPath } from "#parts/options/types";
import type { Reading } from "#versions/forms";

/**
 * Reads `value` as an option's input in its current form, leaving out the keys
 * `schema` refuses as unknown and the issues `isExcused` accepts.
 */
export function readCurrentForm(
  schema: GenericSchema,
  value: unknown,
  isExcused: (path: OptionPath, isMissing: boolean) => boolean,
): Reading<unknown> {
  const checked = checkInput(schema, value);

  if (checked.isValid) {
    return { value };
  }

  // @debt a key one object of a union knows is unknown to its others, and taken for unknown when all of them refuse the value
  const unknown = [
    ...uniqueBy(
      checked.issues
        .filter(({ path, isUnknownKey }) => {
          return isUnknownKey && getAtPath(value, path) !== undefined;
        })
        .map(({ path }) => path),
      (path) => JSON.stringify(path),
    ),
  ];

  if (unknown.length > 0) {
    const reading = readCurrentForm(
      schema,
      unknown.reduce<unknown>(omitAtPath, value),
      isExcused,
    );

    return { ...reading, unknown: [...unknown, ...(reading.unknown ?? [])] };
  }

  const issues = checked.issues.filter(({ path }) => {
    return !isExcused(path, getAtPath(value, path) === undefined);
  });

  return issues.length === 0 ? { value } : { issues };
}
