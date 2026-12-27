import type { GenericSchema } from "valibot";

import { OptionsError } from "#parts/options/errors/OptionsError.ts";
import { checkInput } from "#parts/options/utils/checkInput.ts";
import { createFinding } from "#parts/options/utils/createFinding.ts";
import { locateOption } from "#parts/options/utils/locateOption.ts";
import { renderOptionPath } from "#parts/options/utils/renderOptionPath.ts";
import type { Resolution } from "#parts/options/types";

/**
 * The input of an option as `schema` gives it.
 *
 * @throws {OptionsError} Listing every issue, when `schema` rejects `input`.
 */
export function validate<Value>(
  schema: GenericSchema<Value>,
  input: unknown,
  resolution: Resolution<unknown>,
): Value {
  const checked = checkInput(schema, input);

  if (!checked.isValid) {
    throw new OptionsError(
      renderOptionPath(resolution.path),
      checked.issues.map(({ path, message }) => {
        const option = [...resolution.path, ...path];

        return createFinding(
          "invalid",
          locateOption(resolution, option),
          option,
          `is invalid: ${message}`,
        );
      }),
    );
  }

  return checked.value;
}
