/**
 * An entry of a slot with the extension contributing it.
 */
export interface RegisteredEntry<Extension, Entry> {
  readonly entry: Entry;
  readonly extension: Extension;
}
