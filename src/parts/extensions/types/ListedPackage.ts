import type { EntryShape } from "#parts/extensions/types/EntryShape.ts";
import type { PackageName } from "#parts/extensions/types/PackageName.ts";
import type { Contribution, Package } from "#versions/contributions";

/**
 * A package a config lists, standing for an extension.
 */
export interface ListedPackage {
  readonly name: PackageName;
  readonly package: Required<Package>;
  /**
   * URL of the package's root, slash-terminated.
   */
  readonly root: string;
  /**
   * The flags it states as `true`.
   */
  readonly flags: readonly string[];
  /**
   * The keys it states that no slot or flag reads, each with its export.
   */
  readonly unread: readonly string[];
  /**
   * What it contributes, by slot, as written.
   */
  readonly contributes: Readonly<Record<string, Contribution<EntryShape>>>;
}
