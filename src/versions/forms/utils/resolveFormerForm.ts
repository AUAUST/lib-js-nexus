import { resolveForm } from "#versions/forms/utils/resolveForm.ts";
import type { FormerForm, FormSource } from "#versions/forms/types";

/**
 * Gives the former form `source` states, `upgrade` leading to the next one.
 */
export function resolveFormerForm(
  source: FormSource<unknown>,
  upgrade: FormerForm<unknown>["upgrade"],
): FormerForm<unknown> {
  const form = resolveForm(source);

  return {
    read: (value) => form.read(value),
    upgrade,
  };
}
