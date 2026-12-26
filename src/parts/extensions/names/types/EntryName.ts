/**
 * A name of an entry, as references write it.
 */
export interface EntryName {
  readonly name: string;
  /**
   * `<scope>/<name>` in a slot scoping names, `name` in another: what no two
   * entries of a slot share.
   */
  readonly full: string;
}
