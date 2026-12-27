import { renderFieldPath } from "#versions/forms/utils/renderFieldPath.ts";
import type {
  FieldPath,
  FormerForm,
  Forms,
  Issue,
  Outcome,
  UnreadFields,
  Upgrade,
} from "#versions/forms/types";

function sortUnread(met: readonly (readonly FieldPath[])[]): UnreadFields {
  const [unknown = [], ...left] = met;
  const named = new Set(unknown.map(renderFieldPath));

  return {
    unknown,
    lost: left.flat().filter((path) => !named.has(renderFieldPath(path))),
  };
}

function refuse(
  issues: readonly Issue[],
  met: readonly (readonly FieldPath[])[],
): Outcome<never> {
  return {
    status: met.length === 1 ? "unreadable" : "misupgraded",
    issues,
    ...sortUnread(met),
  };
}

function runUpgrade(
  form: FormerForm<unknown>,
  value: unknown,
  path: readonly string[],
): Upgrade | { readonly cause: unknown } {
  try {
    const upgrade = form.upgrade(value, path);

    return "lacks" in upgrade
      ? { lacks: upgrade.lacks }
      : { value: upgrade.value };
  } catch (cause) {
    return { cause };
  }
}

/**
 * Reads a value whose form is known, through each upgrade from that form on.
 *
 * @param forms - The forms of the contract the value is written for.
 * @param start - The position of the value's form among the former ones, their
 * count standing for the current one.
 * @param value - The value as written.
 * @param path - The keys leading to the value, for its upgrades.
 */
export function readFrom<Value>(
  forms: Forms<Value>,
  start: number,
  value: unknown,
  path: readonly string[] = [],
): Outcome<Value> {
  const pending = (forms.former ?? []).slice(start);
  const met: (readonly FieldPath[])[] = [];

  let carried = value;

  for (const form of pending) {
    const reading = form.read(carried);

    met.push(reading.unknown ?? []);

    if (reading.issues !== undefined) {
      return refuse(reading.issues, met);
    }

    const upgrade = runUpgrade(form, reading.value, path);

    if ("cause" in upgrade) {
      return {
        status: "failed",
        cause: upgrade.cause,
        ...sortUnread(met),
      };
    }

    if ("lacks" in upgrade) {
      return {
        status: "stopped",
        lacks: upgrade.lacks,
        ...sortUnread(met),
      };
    }

    carried = upgrade.value;
  }

  const reading = forms.current.read(carried);

  met.push(reading.unknown ?? []);

  if (reading.issues !== undefined) {
    return refuse(reading.issues, met);
  }

  return {
    status: "read",
    value: reading.value,
    ...sortUnread(met),
  };
}
