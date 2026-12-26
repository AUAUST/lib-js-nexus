import type { MaybePromise } from "@auaust/toolkit/types";

import type { Loadable } from "#parts/extensions/types/Loadable.ts";

/**
 * A value loaded only once needed.
 */
export interface Lazy<T> {
  /**
   * Loads the value, or a module exporting it as `default`; from another export:
   * `const { name } = await import("…"); return name;`.
   */
  load(): MaybePromise<Loadable<T>>;
}
