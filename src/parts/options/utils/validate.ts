import type { GenericSchema } from "valibot";

import { OptionsError } from "#parts/options/errors/OptionsError.ts";
import { checkInput } from "#parts/options/utils/checkInput.ts";
import { createFinding } from "#parts/options/utils/createFinding.ts";
import { renderOptionPath } from "#parts/options/utils/renderOptionPath.ts";
import type { Resolution } from "#parts/options/types";

/**
 * The input of an option as `schema` gives it.
 *
 * @throws {OptionsError} Listing every issue, when `schema` rejects `input`; a
 * plain error, when nothing tells sources apart.
 */
export function validate<Value>(
  schema: GenericSchema<Value>,
  input: unknown,
  resolution: Resolution<unknown>,
): Value {
  const checked = checkInput(schema, input);

  if (checked.isValid) {
    return checked.value;
  }

  const { path: root, locate } = resolution;

  const mistakes = checked.issues.map(({ path, message }) => {
    return { option: [...root, ...path], reason: `is invalid: ${message}` };
  });

  if (locate === undefined) {
    const reasons = mistakes.map(({ option, reason }) => {
      return `- ${renderOptionPath(option)} ${reason}`;
    });

    throw new Error(
      `Invalid ${renderOptionPath(root)}:\n${reasons.join("\n")}`,
    );
  }

  throw new OptionsError(
    renderOptionPath(root),
    mistakes.map(({ option, reason }) => {
      return createFinding("invalid", locate(option), option, reason);
    }),
  );
}
