import { flatMap, map } from "@auaust/toolkit/array";
import { uniqueBy } from "@auaust/toolkit/iterable";

import {
  chooseContributions,
  chooseLoadedNames,
  refuseChoices,
  refusesSlot,
} from "#parts/extensions/choices";
import { ExtensionsError } from "#parts/extensions/errors/ExtensionsError.ts";
import { checkSlot } from "#parts/extensions/utils/checkSlot.ts";
import { createRegistry } from "#parts/extensions/utils/createRegistry.ts";
import { gatherContributions } from "#parts/extensions/utils/gatherContributions.ts";
import { indexDeclarations } from "#parts/extensions/utils/indexDeclarations.ts";
import { observeExtension } from "#parts/extensions/utils/observeExtension.ts";
import { orderListSlot } from "#parts/extensions/utils/orderListSlot.ts";
import { readContributions } from "#parts/extensions/utils/readContributions.ts";
import { readSlots } from "#parts/extensions/utils/readSlots.ts";
import type { Registry } from "#parts/extensions/apis";
import type {
  ExtensionShape,
  Finding,
  StatedChoice,
} from "#parts/extensions/types";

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
 * @throws {Error} A choice names what no extension offers.
 * @throws {ExtensionsError} The extensions break a rule of ownership, requirement
 * or slot, or a contribution cannot be read; each finding is listed.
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
  const {
    slots,
    findings: declaration,
  } = readSlots(indexDeclarations(listed).kinds);

  function leavesOut({ name }: Extension, slot: string): boolean {
    return refusesSlot(
      [choices.get(name)?.choice, choices.get("*")?.choice],
      slot,
    );
  }

  const {
    extensions: current,
    reported,
    findings: reading,
  } = readContributions(listed, slots, { leavesOut });

  const refusals = reported.filter(({ severity }) => severity === "refusal");

  const {
    extensions,
    leftOut,
    unchecked,
    findings: misnamed,
  } = chooseContributions(current, {
    choices,
    refusedSlots: new Set(map(refusals, ({ place }) => place)),
  });

  if (refusals.length === 0) {
    refuseChoices(misnamed);
  }

  const { kinds, findings: ownership } = indexDeclarations(extensions);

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
    ...new Set([...reading, ...contribution]),
    ...misnamed,
    ...map(refusals, ({ message }) => message),
    ...flatMap(ordered, (slot) => slot.findings),
  ];

  if (findings.length > 0) {
    throw new ExtensionsError(
      `Invalid extensions:\n${findings.join("\n")}`,
      refusals,
    );
  }

  const orders = new Map(
    map(ordered, ({ slot, policy, order }) => {
      return [slot, { policy, order }] as const;
    }),
  );

  const kept: readonly Finding[] = [
    ...flatMap(listed, (extension) => {
      return observeExtension(extension, {
        ignoresUnread: leavesOut(extension, "*"),
      });
    }),
    ...reported,
  ];

  return createRegistry(
    {
      extensions,
      findings: [...uniqueBy(kept, ({ key }) => key)],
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
