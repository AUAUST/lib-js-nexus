import { createSkillForms } from "#tests/helpers/createSkillForms.ts";
import type { Contract } from "#versions/contributions";

export function createSkillContract(): Contract<
  Readonly<Record<"title" | "visibility", string>>
> {
  return {
    ...createSkillForms(),
    place: "skills",
    owner: { name: "@host/tool", version: "5.2.0" },
    version: "3.1",
  };
}
