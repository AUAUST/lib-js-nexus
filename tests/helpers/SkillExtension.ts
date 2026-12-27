import type { EntryShape, ExtensionShape } from "@auaust/nexus/extensions";

interface Skill extends EntryShape {
  readonly group?: string | undefined;
}

export interface SkillExtension extends ExtensionShape<
  Readonly<Record<string, Skill>>
> {}
