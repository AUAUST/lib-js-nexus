import type { PackageName } from "#parts/extensions/types/PackageName.ts";
import type { StatedChoice } from "#parts/extensions/types/StatedChoice.ts";

/**
 * What the `extensions` of a config list, its choices apart.
 */
export interface ListedExtensions<Extension> {
  /**
   * The extensions and package names the config lists, flattened.
   */
  readonly extensions: readonly (Extension | PackageName)[];
  /**
   * What the config takes of each library it states a choice for.
   */
  readonly choices: ReadonlyMap<string, StatedChoice>;
}
