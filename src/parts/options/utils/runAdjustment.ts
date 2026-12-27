import { toMessage } from "@auaust/toolkit/error";

import { OptionsError } from "#parts/options/errors/OptionsError.ts";
import { createRefusal } from "#parts/options/utils/createRefusal.ts";
import type { Resolution } from "#parts/options/types";

/**
 * Runs an author's adjustment of an option's input, naming the option's source
 * when it refuses it.
 *
 * @throws {OptionsError} When `adjust` throws, which is then its cause.
 * @throws What `fallback` throws, as no source states a default's computation;
 * what `adjust` throws, when nothing tells sources apart.
 */
export function runAdjustment(
  adjust: (
    input: unknown,
    fallback: () => unknown,
    resolution: Resolution<unknown>,
  ) => unknown,
  input: unknown,
  fallback: () => unknown,
  resolution: Resolution<unknown>,
): unknown {
  const uncomputed = new Set<unknown>();

  function computeFallback(): unknown {
    try {
      return fallback();
    } catch (error) {
      uncomputed.add(error);

      throw error;
    }
  }

  try {
    return adjust(input, computeFallback, resolution);
  } catch (error) {
    throw uncomputed.has(error) || error instanceof OptionsError
      ? error
      : createRefusal(resolution, `is invalid: ${toMessage(error)}`, error);
  }
}
