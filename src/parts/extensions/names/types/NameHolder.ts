/**
 * What goes by a name, and went by others.
 */
export interface NameHolder {
  readonly name: string;
  readonly formerNames?: readonly string[] | undefined;
  /**
   * What errors call it.
   */
  readonly label: string;
}
