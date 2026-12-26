import { flatMap, map } from "@auaust/toolkit/array";

import {
  chooseContributions,
  chooseLoadedNames,
} from "#parts/extensions/choices";
import { checkSlot } from "#parts/extensions/utils/checkSlot.ts";
import { createRegistry } from "#parts/extensions/utils/createRegistry.ts";
import { gatherContributions } from "#parts/extensions/utils/gatherContributions.ts";
import { indexDeclarations } from "#parts/extensions/utils/indexDeclarations.ts";
import { orderListSlot } from "#parts/extensions/utils/orderListSlot.ts";
import { readSlots } from "#parts/extensions/utils/readSlots.ts";
import type { Registry } from "#parts/extensions/apis";
import type { ExtensionShape, StatedChoice } from "#parts/extensions/types";

function findRepeatedNames(
  extensions: readonly ExtensionShape[],
): readonly string[] {
  const names = map(extensions, ({ name }) => name);

  return flatMap(names, (name, index) => {
    return names.indexOf(name) === index
      ? []
      : [`Extension "${name}" is registered twice`];
  });
}

/**
 * Collects the extensions a project registers, in that order, loading no hook or
 * module and evaluating no activation.
 *
 * @throws {Error} A choice names what no extension offers, or the extensions
 * break a rule of ownership, requirement or slot; each finding is listed.
 */
export function collectExtensions<
  Extension extends ExtensionShape,
  Scope = unknown,
>(
  listed: readonly Extension[],
  {
    choices = new Map(),
    matches = (read, produced) => read === produced,
    ...activation
  }: {
    /**
     * What the project takes of each extension, by name; `*` serves those silent.
     */
    choices?: ReadonlyMap<string, StatedChoice>;
    /**
     * Whether an extension is active in the scope a read passes; called
     * again on each read.
     */
    isActive(extension: Extension, scope: Scope): boolean | Promise<boolean>;
    /**
     * Why an extension is inactive, or how to activate it, added to the
     * errors naming it.
     */
    explainInactive?(extension: Extension): string | undefined;
    /**
     * Whether what an entry reads is what another produces, placing the reader
     * after it; equal names by default.
     */
    matches?(read: string, produced: string): boolean;
  },
): Registry<Extension, Scope> {
  const { extensions, leftOut, unchecked } = chooseContributions(listed, {
    choices,
  });

  const { kinds, findings: ownership } = indexDeclarations(extensions);
  const { slots, findings: declaration } = readSlots(kinds);

  const {
    gathered,
    findings: contribution,
  } = gatherContributions(extensions, slots);

  const ordered = map([...slots.values()], (slot) => {
    const items = gathered.get(slot.slot) ?? [];

    const { order, findings } = slot.policy === "list"
      ? orderListSlot({
          slot: slot.slot,
          stages: slot.stages,
          edges: slot.edges,
          items,
          matches,
        })
      : { order: items, findings: [] };

    return {
      slot: slot.slot,
      policy: slot.policy,
      order: map(order, (item) => item.contribution),
      findings: [...checkSlot(slot, items, kinds), ...findings],
    };
  });

  const findings = [
    ...findRepeatedNames(extensions),
    ...ownership,
    ...declaration,
    ...contribution,
    ...flatMap(ordered, (slot) => slot.findings),
  ];

  if (findings.length > 0) {
    throw new Error(`Invalid extensions:\n${findings.join("\n")}`);
  }

  const orders = new Map(
    map(ordered, ({ slot, policy, order }) => {
      return [slot, { policy, order }] as const;
    }),
  );

  return createRegistry(
    {
      extensions,
      kinds,
      slots: orders,
      leftOut,
      chooseNames(slot, offered) {
        const contributors = new Set(
          [
            ...(orders.get(slot)?.order ?? []),
            ...(leftOut.get(slot) ?? []),
          ].map(({ extension }) => extension.name),
        );

        return chooseLoadedNames(slot, offered, {
          choices,
          unchecked,
          contributors,
        });
      },
    },
    activation,
  );
}
