import { flatMap, map } from "@auaust/toolkit/array";
import { entries, keys } from "@auaust/toolkit/object";

import { everyName } from "#parts/extensions/choices/constants";
import { readChoice } from "#parts/extensions/choices/utils/readChoice.ts";
import { refuseChoices } from "#parts/extensions/choices/utils/refuseChoices.ts";
import { suggestName } from "#parts/extensions/names";
import { formatNames } from "#parts/extensions/utils/formatNames.ts";
import type {
  OfferedNames,
  StatedChoice,
  UncheckedName,
} from "#parts/extensions/types";

function checkName(
  { extension, name, statement }: UncheckedName,
  offered: readonly OfferedNames[],
  contributors: ReadonlySet<string>,
): readonly string[] {
  const covered = extension === everyName ? contributors : new Set([extension]);

  const loaded = offered.filter((entry) => covered.has(entry.extension));

  const names = flatMap(loaded, (entry) => keys(entry.names));

  const answering = new Set(map(offered, (entry) => entry.extension));
  const isComplete = [...covered].every((name) => answering.has(name));

  return names.includes(name) || !isComplete
    ? []
    : [
        `${statement} names "${name}": no entry has that name; entries: ${formatNames(names)}${suggestName(name, names)}`,
      ];
}

/**
 * The names the project takes of each of `offered`, in order: a name it does not
 * take unnamed needs a choice naming it.
 *
 * @throws {Error} A choice states a name none of the entries it covers holds;
 * one covering an extension absent from `offered` is not checked.
 */
export function chooseLoadedNames(
  slot: string,
  offered: readonly OfferedNames[],
  {
    choices,
    unchecked,
    contributors,
  }: {
    choices: ReadonlyMap<string, StatedChoice>;
    unchecked: readonly UncheckedName[];
    /**
     * Every extension contributing to `slot`, taken and active or not.
     */
    contributors: ReadonlySet<string>;
  },
): readonly (readonly string[])[] {
  const findings = flatMap(
    unchecked.filter((stated) => stated.slot === slot),
    (stated) => checkName(stated, offered, contributors),
  );

  refuseChoices(findings);

  const shared = choices.get(everyName)?.choice;

  return map(offered, ({ extension, names }) => {
    const own = choices.get(extension)?.choice;

    return flatMap(entries(names), ([name, byDefault]) => {
      const verdict = (
        readChoice(own, slot, [name]) ?? readChoice(shared, slot, [name])
      );

      const taken = verdict === undefined || (verdict.taken && !verdict.named)
        ? byDefault
        : verdict.taken;

      return taken ? [name] : [];
    });
  });
}
