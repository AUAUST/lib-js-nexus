import { isString } from "@auaust/toolkit/string";

import type { Form, Issue } from "#versions/forms";

/**
 * Creates a form of required text fields, the fields it does not list unknown.
 */
export function createForm<Field extends string>(
  ...fields: readonly Field[]
): Form<Readonly<Record<Field, string>>> {
  return {
    read(value) {
      const stated = new Map(Object.entries(new Object(value)));
      const known = new Map<string, string>();
      const issues: Issue[] = [];

      for (const field of fields) {
        const text = stated.get(field);

        if (isString(text)) {
          known.set(field, text);
        } else {
          issues.push({ message: "must be a text", path: [field] });
        }
      }

      const unknown = [...stated.keys()]
        .filter((name) => !fields.some((field) => field === name))
        .map((name) => [name]);

      if (issues.length > 0) {
        return { issues, unknown };
      }

      return {
        value: Object.fromEntries(known) as Record<Field, string>,
        unknown,
      };
    },
  };
}
