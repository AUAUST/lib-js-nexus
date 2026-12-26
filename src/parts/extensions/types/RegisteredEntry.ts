/**
 * An entry of a slot with the extension contributing it.
 */
export interface RegisteredEntry<Extension, Entry> {
  readonly entry: Entry;
  readonly extension: Extension;
  /**
   * The names the entry had, as written, when it states any.
   */
  readonly formerNames?: readonly string[];
}
