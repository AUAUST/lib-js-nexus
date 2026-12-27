import type {
  FunctionName,
  Opening,
  SurfaceEntry,
} from "#parts/surfaces/types";

/**
 * Opens the versioned entries packages installed in one project offer.
 */
export interface SurfaceOpener<Entries extends object> {
  /**
   * The functions `names` of `entry`, written `<package>/<surface>/v<N>`, or
   * why they cannot be had: another version is refused before any code of the
   * package runs, a missing function before any is called.
   *
   * @throws {Error} `entry` is written otherwise, the package's manifest cannot
   * be read, or its own code fails while loading.
   */
  open<
    Entry extends SurfaceEntry<Entries>,
    Name extends FunctionName<Entries[Entry]>,
  >(
    entry: Entry,
    names: readonly Name[],
  ): Promise<Opening<Pick<Entries[Entry], Name>>>;
}
