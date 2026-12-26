import type { ExtensionChoice } from "#parts/extensions/types/ExtensionChoice.ts";

/**
 * What a project takes of an extension, with where it says so.
 */
export interface StatedChoice {
  /**
   * Where the project states the choice, named in errors.
   */
  readonly statement: string;
  readonly choice: ExtensionChoice;
}
