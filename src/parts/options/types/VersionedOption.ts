import type { FormerForm } from "#parts/options/types/FormerForm.ts";

/**
 * How an option carries over what was written for a former version.
 */
export interface VersionedOption {
  /**
   * The forms its value had, oldest first, each upgrading to the next.
   *
   * @default none
   */
  readonly former?: readonly FormerForm[] | undefined;
  /**
   * The keys it had in the object holding it, still read there.
   *
   * @default none
   */
  readonly formerNames?: readonly string[] | undefined;
}
