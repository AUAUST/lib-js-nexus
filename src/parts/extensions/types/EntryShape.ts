import type { Renamable } from "#parts/extensions/types/Renamable.ts";

/**
 * What the registry reads of an entry: the name its slot tells it by, the stage
 * it belongs to, and the names it reads and produces, ordering it among others.
 */
export interface EntryShape extends Renamable {
  /**
   * The names it had, taken out before its slot's form reads it and
   * given beside it.
   */
  readonly formerNames?: readonly string[];
  readonly name?: string | undefined;
  readonly stage?: string | undefined;
  readonly reads?: readonly string[] | undefined;
  readonly produces?: readonly string[] | undefined;
}
