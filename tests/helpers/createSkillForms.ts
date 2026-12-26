import { createForm } from "#tests/helpers/createForm.ts";
import type { FormerForm, Forms } from "#versions/forms";

/**
 * Creates the forms of a skill: named, then titled, then stating its visibility,
 * which nothing gives a skill titled "secret".
 */
export function createSkillForms(): Forms<
  Readonly<Record<"title" | "visibility", string>>
> {
  const named: FormerForm<{ readonly name: string }> = {
    ...createForm("name"),
    upgrade({ name }) {
      return {
        value: { title: name },
      };
    },
  };

  const titled: FormerForm<{ readonly title: string }> = {
    ...createForm("title"),
    upgrade({ title }) {
      return title === "secret"
        ? {
            lacks: {
              fact: `the visibility of "${title}"`,
              statedIn: `skills.${title}.visibility`,
            },
          }
        : {
            value: { title, visibility: "public" },
          };
    },
  };

  return {
    current: createForm("title", "visibility"),
    former: [named, titled],
  };
}
