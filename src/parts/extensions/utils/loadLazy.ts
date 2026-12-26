import { isObject } from "@auaust/toolkit";
import { getOwn, keys } from "@auaust/toolkit/object";

import type { Lazy, Loadable } from "#parts/extensions/types";

function isModuleNamespace<T>(
  loaded: Loadable<T>,
): loaded is { readonly default: T } {
  if (Object.prototype.toString.call(loaded) === "[object Module]") {
    return true;
  }

  return isObject(loaded) && getOwn(loaded, "__esModule") === true;
}

/**
 * The value `lazy` loads, a module, native or marking `__esModule`, giving
 * its `default` export.
 *
 * @throws {TypeError} When a module has no `default` export.
 */
export async function loadLazy<T>(lazy: Lazy<T>): Promise<T> {
  const loaded = await lazy.load();

  if (!isModuleNamespace(loaded)) {
    return loaded;
  }

  const names = keys(loaded);

  if (!names.includes("default")) {
    throw new TypeError(
      `A lazy loader must give a value or a module with a default export; the module exports ${names.length === 0 ? "nothing" : names.join(", ")}`,
    );
  }

  return loaded.default;
}
