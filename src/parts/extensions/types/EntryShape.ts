/**
 * What the registry reads of an entry: the name its slot tells it by, the stage
 * it belongs to, and the names it reads and produces, ordering it among others.
 */
export interface EntryShape {
  readonly name?: string;
  readonly stage?: string;
  readonly reads?: readonly string[];
  readonly produces?: readonly string[];
}
