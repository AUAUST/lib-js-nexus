import type { EntryShape } from "#parts/extensions/types/EntryShape.ts";
import type { PackageName } from "#parts/extensions/types/PackageName.ts";

/**
 * A package a config lists, standing for an extension.
 */
export interface ListedPackage {
  readonly name: PackageName;
  /**
   * URL of the package's root, slash-terminated.
   */
  readonly root: string;
  /**
   * The flags it states as `true`.
   */
  readonly flags: readonly string[];
  /**
   * The entries it states, by slot.
   */
  readonly contributes: Readonly<Record<string, readonly EntryShape[]>>;
}
