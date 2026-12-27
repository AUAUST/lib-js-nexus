import { flatMap, map } from "@auaust/toolkit/array";
import { freeze } from "@auaust/toolkit/object";

import {
  createRenamedFinding,
  findClosestEntry,
  findNamedEntries,
  readEntryNames,
} from "#parts/extensions/names";
import { formatNames } from "#parts/extensions/utils/formatNames.ts";
import { loadLazy } from "#parts/extensions/utils/loadLazy.ts";
import { formatSuggestion } from "#versions/names";
import type { Registry } from "#parts/extensions/apis";
import type {
  EntryOf,
  EntryShape,
  ExtensionShape,
  Finding,
  HookEntry,
  NameResolution,
  OfferedNames,
  PayloadOf,
  RegisteredEntry,
  SlotOf,
  SlotPolicy,
} from "#parts/extensions/types";

interface CollectedSlots<Extension extends ExtensionShape> {
  slots: ReadonlyMap<
    string,
    {
      readonly policy: SlotPolicy;
      readonly nameScope: string | undefined;
      readonly order: readonly RegisteredEntry<Extension, EntryShape>[];
    }
  >;
  leftOut: ReadonlyMap<
    string,
    readonly RegisteredEntry<Extension, EntryShape>[]
  >;
  chooseNames(
    slot: string,
    offered: readonly OfferedNames[],
  ): readonly (readonly string[])[];
}

interface ReadsContext<Extension, Scope> {
  activate(
    roots: readonly Extension[],
    scope: Scope,
  ): Promise<ReadonlySet<Extension>>;
  explain(extension: Extension): string;
  /**
   * Adds to the registry's findings.
   */
  report(finding: Finding): void;
}

function listNamed<Extension>(
  contributions: readonly RegisteredEntry<Extension, EntryShape>[],
  nameScope: string | undefined,
) {
  return flatMap(contributions, (contribution) => {
    const names = readEntryNames(contribution, nameScope);

    return names === undefined ? [] : [{ ...names, contribution }];
  });
}

function resolveAmong<Extension>(
  name: string,
  {
    order,
    nameScope,
  }: {
    readonly order: readonly RegisteredEntry<Extension, EntryShape>[];
    readonly nameScope: string | undefined;
  },
  leftOut: readonly RegisteredEntry<Extension, EntryShape>[] = [],
): NameResolution<Extension, EntryShape> {
  const offered = listNamed(order, nameScope);

  for (const [isLeftOut, among] of [
    [false, offered],
    [true, listNamed(leftOut, nameScope)],
  ] as const) {
    const named = findNamedEntries(among, name);
    const [first] = named;

    if (first === undefined) {
      continue;
    }

    const candidates = [...new Set(map(named, ({ full }) => full))];

    return candidates.length > 1
      ? { status: "ambiguous", candidates }
      : {
          status: "known",
          contribution: first.contribution,
          renamedTo: first.full === name || first.name === name
            ? undefined
            : first.full,
          isLeftOut,
        };
  }

  return { status: "unknown", closest: findClosestEntry(name, offered) };
}

/**
 * @throws {Error} When `resolution` gives no entry the project takes, or one
 * absent from `active`.
 */
function requireSelected<Extension extends ExtensionShape, Entry>(
  slot: string,
  name: string,
  active: readonly RegisteredEntry<Extension, EntryShape>[],
  resolution: NameResolution<Extension, Entry>,
  explain: (extension: Extension) => string,
): Extract<NameResolution<Extension, Entry>, { readonly status: "known" }> {
  if (resolution.status !== "known") {
    const names = flatMap(active, ({ entry }) => {
      return entry.name ?? [];
    });

    const suggestion = resolution.status === "unknown"
      ? formatSuggestion(resolution.closest)
      : "";

    throw new Error(
      `Slot "${slot}" has no entry "${name}"; active entries: ${formatNames(names)}${suggestion}`,
    );
  }

  const { contribution, isLeftOut } = resolution;
  const { entry: selected, extension } = contribution;

  if (isLeftOut) {
    throw new Error(
      `Entry "${name}" of slot "${slot}" belongs to ${extension.name}, of which the project leaves it out`,
    );
  }

  if (!active.some(({ entry }) => entry === selected)) {
    throw new Error(
      `Entry "${name}" of slot "${slot}" belongs to ${extension.name}, which is inactive${explain(extension)}`,
    );
  }

  return resolution;
}

function createSelectionFinding(
  slot: string,
  former: string,
  current: string,
  source: string,
): Finding {
  return createRenamedFinding({
    source,
    subject: `entry of slot "${slot}"`,
    former,
    current,
  });
}

/**
 * Creates the reads of a registry's slots.
 */
export function createSlotReads<Extension extends ExtensionShape, Scope>(
  {
    slots,
    leftOut: excluded,
    chooseNames: chooseLoaded,
  }: CollectedSlots<Extension>,
  { activate, explain, report }: ReadsContext<Extension, Scope>,
): Pick<
  Registry<Extension, Scope>,
  | "registered"
  | "leftOut"
  | "resolve"
  | "chooseNames"
  | "contributions"
  | "select"
  | "emit"
> {
  function slotRecord(slot: string) {
    const record = slots.get(slot);

    if (record === undefined) {
      throw new Error(`Unknown slot "${slot}"`);
    }

    return record;
  }

  async function activeOrder(
    slot: string,
    scope: Scope,
    policy?: "bucket" | "hook",
  ): Promise<readonly RegisteredEntry<Extension, EntryShape>[]> {
    const record = slotRecord(slot);

    if (policy !== undefined && record.policy !== policy) {
      throw new Error(`Slot "${slot}" is not a ${policy}`);
    }

    const contributors = new Set(
      record.order.map(({ extension }) => extension),
    );

    const active = await activate([...contributors], scope);

    return record.order.filter(({ extension }) => active.has(extension));
  }

  // @debt the per-slot maps erase each slot's entry type, so reads cast them back
  function registered<Slot extends SlotOf<Extension>>(
    slot: Slot,
  ): readonly RegisteredEntry<Extension, EntryOf<Extension, Slot>>[] {
    const { order } = slotRecord(slot);

    return freeze(
      order as readonly RegisteredEntry<Extension, EntryOf<Extension, Slot>>[],
    );
  }

  function leftOut<Slot extends SlotOf<Extension>>(
    slot: Slot,
  ): readonly RegisteredEntry<Extension, EntryOf<Extension, Slot>>[] {
    slotRecord(slot);

    const contributed = excluded.get(slot) ?? [];

    return freeze(
      contributed as readonly RegisteredEntry<
        Extension,
        EntryOf<Extension, Slot>
      >[],
    );
  }

  function resolve<Slot extends SlotOf<Extension>>(
    slot: Slot,
    name: string,
  ): NameResolution<Extension, EntryOf<Extension, Slot>> {
    const resolution = resolveAmong(name, slotRecord(slot), excluded.get(slot));

    return freeze(
      resolution as NameResolution<Extension, EntryOf<Extension, Slot>>,
    );
  }

  function chooseNames(
    slot: SlotOf<Extension>,
    offered: readonly OfferedNames[],
  ): readonly (readonly string[])[] {
    slotRecord(slot);

    return chooseLoaded(slot, offered);
  }

  async function contributions<Slot extends SlotOf<Extension>>(
    slot: Slot,
    scope: Scope,
  ): Promise<readonly RegisteredEntry<Extension, EntryOf<Extension, Slot>>[]> {
    const order = await activeOrder(slot, scope);

    return freeze(
      order as readonly RegisteredEntry<Extension, EntryOf<Extension, Slot>>[],
    );
  }

  async function select<Slot extends SlotOf<Extension>>(
    slot: Slot,
    name: string,
    scope: Scope,
    statement?: string,
  ): Promise<RegisteredEntry<Extension, EntryOf<Extension, Slot>>> {
    const order = await activeOrder(slot, scope, "bucket");

    const {
      contribution,
      renamedTo,
    } = requireSelected(slot, name, order, resolve(slot, name), explain);

    if (renamedTo !== undefined && statement !== undefined) {
      report(createSelectionFinding(slot, name, renamedTo, statement));
    }

    return contribution;
  }

  async function emit<Slot extends SlotOf<Extension>>(
    slot: Slot,
    payload: PayloadOf<EntryOf<Extension, Slot>>,
    scope: Scope,
  ): Promise<void> {
    const order = await activeOrder(slot, scope, "hook");

    for (const { entry } of order) {
      const subscriber = await loadLazy(entry as HookEntry<typeof payload>);

      await subscriber(payload);
    }
  }

  return {
    registered,
    leftOut,
    resolve,
    chooseNames,
    contributions,
    select,
    emit,
  };
}
