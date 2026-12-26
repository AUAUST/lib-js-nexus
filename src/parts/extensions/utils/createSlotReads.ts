import { freeze } from "@auaust/toolkit/object";

import { loadLazy } from "#parts/extensions/utils/loadLazy.ts";
import type { Registry } from "#parts/extensions/apis";
import type {
  EntryOf,
  EntryShape,
  ExtensionShape,
  HookEntry,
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

function explainMissing(
  slot: string,
  name: string,
  active: readonly RegisteredEntry<ExtensionShape, EntryShape>[],
  leftOut: readonly RegisteredEntry<ExtensionShape, EntryShape>[],
): string {
  const refused = leftOut.find(({ entry }) => entry.name === name);

  if (refused !== undefined) {
    return `Entry "${name}" of slot "${slot}" belongs to ${refused.extension.name}, of which the project leaves it out`;
  }

  const names = active.map(({ entry }) => entry.name);

  return `Slot "${slot}" has no entry "${name}"; active entries: ${names.length > 0 ? names.join(", ") : "none"}`;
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
  {
    activate,
    explain,
  }: {
    activate(
      roots: readonly Extension[],
      scope: Scope,
    ): Promise<ReadonlySet<Extension>>;
    explain(extension: Extension): string;
  },
): Pick<
  Registry<Extension, Scope>,
  "registered" | "leftOut" | "chooseNames" | "contributions" | "select" | "emit"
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
  ): Promise<RegisteredEntry<Extension, EntryOf<Extension, Slot>>> {
    const order = await activeOrder(slot, scope, "bucket");

    const selected = slots
      .get(slot)
      ?.order.find(({ entry }) => entry.name === name);

    if (selected === undefined) {
      throw new Error(explainMissing(slot, name, order, leftOut(slot)));
    }

    if (!order.includes(selected)) {
      throw new Error(
        `Entry "${name}" of slot "${slot}" belongs to ${selected.extension.name}, which is inactive${explain(selected.extension)}`,
      );
    }

    return selected as RegisteredEntry<Extension, EntryOf<Extension, Slot>>;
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
    chooseNames,
    contributions,
    select,
    emit,
  };
}
