import { isBoolean, isPlainObject } from "@auaust/toolkit";
import { flatMap, isNonEmptyArray, map } from "@auaust/toolkit/array";
import { entries, keys, mapValues } from "@auaust/toolkit/object";

import { everyName } from "#parts/extensions/choices/constants";
import { readChoice } from "#parts/extensions/choices/utils/readChoice.ts";
import { refusesSlot } from "#parts/extensions/choices/utils/refusesSlot.ts";
import {
  findClosestEntry,
  findNamedEntries,
  readEntryNames,
  type EntryNames,
} from "#parts/extensions/names";
import { formatNames } from "#parts/extensions/utils/formatNames.ts";
import { listSlotDeclarations } from "#parts/extensions/utils/listSlotDeclarations.ts";
import { readContributed } from "#parts/extensions/utils/readContributed.ts";
import { registerEntry } from "#parts/extensions/utils/registerEntry.ts";
import {
  createRenamedFinding,
  formatSuggestion,
  suggestName,
  type RenamedFinding,
} from "#versions/names";
import type { ResolvedChoice } from "#parts/extensions/choices/types";
import type {
  EntryShape,
  ExtensionShape,
  RegisteredEntry,
  UncheckedName,
} from "#parts/extensions/types";
import type { Finding as ContributionFinding } from "#versions/contributions";

interface Checked {
  readonly findings: readonly string[];
  readonly renamed: readonly RenamedFinding[];
  readonly unchecked: readonly UncheckedName[];
}

type Refusal = Pick<ContributionFinding, "source" | "place">;

type SlotNames = ReadonlyMap<string, readonly EntryNames[]>;

type ReadNames = (slot: string, entry: EntryShape) => EntryNames | undefined;

/**
 * Reads the names of each entry of a slot once, so that they compare by identity.
 */
function createNameReader(
  extensions: readonly ExtensionShape[],
  nameScopes: ReadonlyMap<string, string | undefined>,
  formerNames: ReadonlyMap<EntryShape, readonly string[]>,
): ReadNames {
  const contributed = flatMap(extensions, (extension) => {
    return entries(readContributed(extension));
  });

  const known = new Map(
    [...Map.groupBy(contributed, ([slot]) => slot)].map(([slot, lists]) => {
      const names = flatMap(lists, ([, list]) => {
        return map(list, (entry) => {
          const read = readEntryNames(
            { entry, formerNames: formerNames.get(entry) ?? [] },
            nameScopes.get(slot),
          );

          return [entry, read] as const;
        });
      });

      return [slot, new Map(names)] as const;
    }),
  );

  return (slot, entry) => {
    return known.get(slot)?.get(entry);
  };
}

function listOffered(
  extensions: readonly ExtensionShape[],
  readNames: ReadNames,
): SlotNames {
  const contributed = flatMap(extensions, (extension) => {
    return entries(readContributed(extension));
  });

  return new Map(
    [...Map.groupBy(contributed, ([slot]) => slot)].map(([slot, lists]) => {
      const names = flatMap(lists, ([, list]) => {
        return flatMap(list, (entry) => {
          const read = readNames(slot, entry);

          return read === undefined ? [] : [read];
        });
      });

      return [slot, names] as const;
    }),
  );
}

/**
 * What a choice covering the entries `covered` may call one of them, the most
 * precise first; a former name another now holds is no longer its own.
 */
function listKeys(
  names: EntryNames | undefined,
  covered: readonly EntryNames[] = [],
): readonly string[] {
  if (names === undefined) {
    return [];
  }

  const former = flatMap(names.former, ({ full, name }) => [full, name]);

  return [
    names.full,
    names.name,
    ...former.filter((key) => findNamedEntries(covered, key).includes(names)),
  ];
}

/**
 * The slots refusing something of `extensions`, in which a name may look absent.
 */
function listRefusedSlots(
  refusals: readonly Refusal[],
  extensions: readonly ExtensionShape[],
): ReadonlySet<string> {
  const names = new Set(map(extensions, ({ name }) => name));

  return new Set(
    flatMap(refusals, ({ source, place }) => {
      return names.has(source) ? [place] : [];
    }),
  );
}

function checkEntryName(
  key: string,
  slots: readonly (readonly EntryNames[])[],
): string | undefined {
  const matching = map(slots, (names) => findNamedEntries(names, key));

  if (!matching.some((names) => isNonEmptyArray(names))) {
    const known = flatMap(slots, (names) => names);
    const closest = findClosestEntry(key, known);

    return `no entry has that name; entries: ${formatNames(
      map(known, ({ full }) => {
        return full;
      }),
    )}${formatSuggestion(closest)}`;
  }

  for (const names of matching) {
    const candidates = new Set(map(names, ({ full }) => full));

    if (candidates.size > 1) {
      return `several entries have that name; write one of: ${formatNames([...candidates])}`;
    }
  }
}

function listRenamed(
  key: string,
  source: string,
  slots: SlotNames,
): readonly RenamedFinding[] {
  return flatMap([...slots], ([slot, names]) => {
    const [named] = findNamedEntries(names, key);

    return named === undefined || named.full === key || named.name === key
      ? []
      : [
          createRenamedFinding({
            source,
            subject: `entry of slot "${slot}"`,
            former: key,
            current: named.full,
          }),
        ];
  });
}

function checkStatement(
  covering: string,
  { statement, choice, writtenSlots }: ResolvedChoice,
  offered: SlotNames,
  loadedSlots: ReadonlySet<string>,
  refusedSlots: ReadonlySet<string>,
): Checked {
  if (isBoolean(choice)) {
    return {
      findings: [],
      renamed: [],
      unchecked: [],
    };
  }

  const unchecked: UncheckedName[] = [];
  const renamed: RenamedFinding[] = [];

  const findings = flatMap(entries(choice), ([slot, slotChoice]) => {
    const names = offered.get(slot);
    const written = writtenSlots.get(slot) ?? slot;

    if (slot !== everyName && names === undefined) {
      const named = isPlainObject(slotChoice)
        ? keys(slotChoice).filter((key) => key !== everyName)
        : [];

      const choosing = isNonEmptyArray(named)
        ? ` for ${formatNames(map(named, (key) => `"${key}"`))}`
        : "";

      return [
        `${statement} names the slot "${written}"${choosing}, which gets no contribution there; slots: ${formatNames([...offered.keys()])}${suggestName(slot, [...offered.keys()])}`,
      ];
    }

    if (slotChoice === undefined || isBoolean(slotChoice)) {
      return [];
    }

    const source = `${statement}["${written}"]`;

    const covered = slot === everyName ? [...offered.keys()] : [slot];
    const loaded = covered.filter((name) => loadedSlots.has(name));

    const slots: SlotNames = names === undefined
      ? offered
      : new Map([[slot, names]]);

    return flatMap(keys(slotChoice), (key) => {
      const finding = key === everyName
        ? undefined
        : checkEntryName(key, [...slots.values()]);

      if (finding === undefined && key !== everyName) {
        renamed.push(...listRenamed(key, source, slots));
      }

      if (
        finding === undefined ||
        covered.some((name) => refusedSlots.has(name))
      ) {
        return [];
      }

      if (isNonEmptyArray(loaded)) {
        // @debt a name stated under `*` stays unchecked when several slots know their names once loaded, as each is read apart
        if (loaded.length === 1) {
          unchecked.push({
            extension: covering,
            slot: loaded[0],
            name: key,
            statement: source,
          });
        }

        return [];
      }

      return [`${source} names "${key}": ${finding}`];
    });
  });

  return {
    findings,
    renamed,
    unchecked,
  };
}

/**
 * Parts from `extensions` the contributions `choices`, by extension name, leave
 * out; an extension's own choice beats that of `*`, and what none covers is taken.
 */
export function chooseContributions<Extension extends ExtensionShape>(
  extensions: readonly Extension[],
  {
    choices,
    refusals,
    formerNames,
  }: {
    choices: ReadonlyMap<string, ResolvedChoice>;
    /**
     * What slots refuse, `source` naming the extension and `place` the slot.
     */
    refusals: readonly Refusal[];
    /**
     * The former names entries state, by entry.
     */
    formerNames: ReadonlyMap<EntryShape, readonly string[]>;
  },
): {
  readonly extensions: readonly Extension[];
  /**
   * The contributions left out, by slot.
   */
  readonly leftOut: ReadonlyMap<
    string,
    readonly RegisteredEntry<Extension, EntryShape>[]
  >;
  /**
   * The names stated that only loaded entries can confirm.
   */
  readonly unchecked: readonly UncheckedName[];
  /**
   * The former names of entries the choices state.
   */
  readonly renamed: readonly RenamedFinding[];
  /**
   * What the choices name that does not exist, or that several scopes hold.
   */
  readonly findings: readonly string[];
} {
  if (choices.size === 0) {
    return {
      extensions,
      leftOut: new Map(),
      unchecked: [],
      renamed: [],
      findings: [],
    };
  }

  const declarations = listSlotDeclarations(extensions);

  const loadedSlots = new Set(
    flatMap(declarations, ([slot, declaration]) => {
      return "loadedNames" in declaration && declaration.loadedNames
        ? [slot]
        : [];
    }),
  );

  const nameScopes: ReadonlyMap<string, string | undefined> = new Map(
    map(declarations, ([slot, declaration]) => {
      return [
        slot,
        "nameScope" in declaration ? declaration.nameScope : undefined,
      ] as const;
    }),
  );

  const readNames = createNameReader(extensions, nameScopes, formerNames);

  const registered = map(extensions, (extension) => extension.name);

  const checked = map([...choices], ([name, stated]): Checked => {
    const covered = name === everyName
      ? extensions
      : extensions.filter((extension) => extension.name === name);

    return isNonEmptyArray(covered)
      ? checkStatement(
          name,
          stated,
          listOffered(covered, readNames),
          loadedSlots,
          listRefusedSlots(refusals, covered),
        )
      : {
          findings: [
            `${stated.statement} names no registered extension; extensions: ${formatNames(
              registered,
            )}${suggestName(name, registered)}`,
          ],
          renamed: [],
          unchecked: [],
        };
  });

  const findings = flatMap(checked, (result) => result.findings);

  const shared = choices.get(everyName)?.choice;

  const refused: {
    readonly slot: string;
    readonly contribution: RegisteredEntry<Extension, EntryShape>;
  }[] = [];

  const offeredByAll = listOffered(extensions, readNames);

  const chosen = map(extensions, (extension) => {
    const own = choices.get(extension.name)?.choice;

    if (own === undefined && shared === undefined) {
      return extension;
    }

    const offered = listOffered([extension], readNames);

    const contributes = mapValues(
      readContributed(extension),
      (contributed, slot) => {
        return contributed.filter((entry) => {
          const names = readNames(slot, entry);
          const ownKeys = listKeys(names, offered.get(slot));
          const sharedKeys = listKeys(names, offeredByAll.get(slot));

          const taken = loadedSlots.has(slot)
            ? !refusesSlot([own, shared], slot)
            : ((
                readChoice(own, slot, ownKeys) ??
                readChoice(shared, slot, sharedKeys)
              )?.taken ?? true);

          if (!taken) {
            refused.push({
              slot,
              contribution: registerEntry(entry, extension, formerNames),
            });
          }

          return taken;
        });
      },
    );

    return { ...extension, contributes };
  });

  const bySlot = Map.groupBy(refused, ({ slot }) => slot);

  return {
    extensions: chosen,
    leftOut: new Map(
      map([...bySlot], ([slot, contributions]) => {
        return [
          slot,
          map(contributions, ({ contribution }) => contribution),
        ] as const;
      }),
    ),
    findings,
    renamed: flatMap(checked, (result) => result.renamed),
    unchecked: flatMap(checked, (result) => result.unchecked),
  };
}
