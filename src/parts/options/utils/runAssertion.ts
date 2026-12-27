import { toMessage } from "@auaust/toolkit/error";

import { createRefusal } from "#parts/options/utils/createRefusal.ts";
import { renderOptionPath } from "#parts/options/utils/renderOptionPath.ts";
import type { Resolution } from "#parts/options/types";

/**
 * Runs an author's check of an option's value, naming the option's source
 * when it refuses it.
 *
 * @throws {OptionsError} When `assert` throws, which is then its cause; what
 * `assert` throws, when nothing tells sources apart.
 */
export function runAssertion<Value>(
  assert: ((value: Value, name: string) => void) | undefined,
  value: Value,
  resolution: Resolution<unknown>,
): void {
  try {
    assert?.(value, renderOptionPath(resolution.path));
  } catch (error) {
    throw createRefusal(resolution, `is invalid: ${toMessage(error)}`, error);
  }
}
