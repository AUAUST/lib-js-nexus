import { isBoolean } from "@auaust/toolkit";
import { flatMap } from "@auaust/toolkit/array";
import { getOwn } from "@auaust/toolkit/object";

import { everyName } from "#parts/extensions/choices/constants";
import type { ExtensionChoice } from "#parts/extensions/types";

/**
 * Whether the choices, the first stating beating the others, leave out all of
 * `slot`, whatever its entries hold.
 */
export function refusesSlot(
  choices: readonly (ExtensionChoice | undefined)[],
  slot: string,
): boolean {
  const stated = flatMap(choices, (choice) => {
    return choice === undefined || isBoolean(choice)
      ? [choice]
      : [getOwn(choice, slot), getOwn(choice, everyName)];
  });

  return stated.find((candidate) => candidate !== undefined) === false;
}
