import { isMethod } from "@auaust/toolkit";
import { assemble, flatMap, map } from "@auaust/toolkit/array";

import { readEntryNames } from "#parts/extensions/names";
import { describeContractError } from "#parts/extensions/utils/describeContractError.ts";
import { renderFieldPath } from "#versions/forms";
import { indexFormerNames } from "#versions/names";
import type {
  DeclaredSlot,
  ExtensionShape,
  LabelledEntry,
  OwnedKinds,
} from "#parts/extensions/types";

function listStages(stages: readonly string[] | undefined): string {
  return stages === undefined || stages.length === 0
    ? "none"
    : stages.join(", ");
}

function checkEdges<Extension extends ExtensionShape>(
  { slot, edges }: DeclaredSlot<Extension>,
  { contribution: { entry }, label }: LabelledEntry<Extension>,
  kinds: OwnedKinds<Extension>,
  findings: string[],
): void {
  if (edges === false) {
    if (entry.reads != null || entry.produces != null) {
      findings.push(
        `${label} in slot "${slot}" declares reads or produces, but the slot has no edges`,
      );
    }
  } else if (edges !== true) {
    const edgeNames = assemble(entry.reads, entry.produces);

    for (const name of edgeNames) {
      const declared = edges.kinds.some((kind) => {
        return kinds.get(kind)?.has(name) === true;
      });

      if (!declared) {
        findings.push(
          `${label} in slot "${slot}" names "${name}", which no extension declares in ${edges.kinds.join(" or ")}`,
        );
      }
    }
  }
}

function checkEntry<Extension extends ExtensionShape>(
  declared: DeclaredSlot<Extension>,
  item: LabelledEntry<Extension>,
  kinds: OwnedKinds<Extension>,
  findings: string[],
): void {
  const { slot, policy, stages } = declared;

  const {
    contribution: { entry },
    label,
  } = item;

  if (entry.stage == null) {
    if (stages !== undefined) {
      findings.push(
        `${label} in slot "${slot}" names no stage: ${listStages(stages)}`,
      );
    }
  } else if (stages?.includes(entry.stage) !== true) {
    findings.push(
      `${label} in slot "${slot}" names stage "${entry.stage}", not one of: ${listStages(stages)}`,
    );
  }

  checkEdges(declared, item, kinds, findings);

  if (policy === "bucket" && entry.name == null) {
    findings.push(
      `${label} in slot "${slot}" has no name, which a bucket requires`,
    );
  }

  if (policy === "hook" && !isMethod(entry, "load")) {
    findings.push(`${label} in hook slot "${slot}" has no load function`);
  }
}

function validateEntries<Extension extends ExtensionShape>(
  { slot, validator }: DeclaredSlot<Extension>,
  items: readonly LabelledEntry<Extension>[],
  findings: string[],
): void {
  for (const { contribution, label } of items) {
    const issues = validator?.read(contribution.entry).issues ?? [];

    for (const { message, path = [] } of issues) {
      const field = renderFieldPath(path);

      findings.push(
        `${label} in slot "${slot}": ${message}${field === "" ? "" : ` at ${field}`}`,
      );
    }
  }
}

function checkNames<Extension extends ExtensionShape>(
  { slot, nameScope }: DeclaredSlot<Extension>,
  items: readonly LabelledEntry<Extension>[],
  findings: string[],
): void {
  const firsts = new Map<string, Extension>();

  for (const { contribution } of items) {
    const { entry, extension } = contribution;

    if (entry.name == null) {
      continue;
    }

    const scope = nameScope === undefined
      ? ""
      : ` in ${nameScope} "${String(Reflect.get(entry, nameScope))}"`;

    const scoped = `"${entry.name}"${scope}`;

    const first = firsts.get(scoped);

    if (first === undefined) {
      firsts.set(scoped, extension);
    } else {
      findings.push(
        `Slot "${slot}" has two entries named ${scoped}, from ${first.name} and ${extension.name}`,
      );
    }
  }

  const holders = flatMap(items, ({ contribution, label }) => {
    const names = readEntryNames(contribution, nameScope);

    return names === undefined
      ? []
      : [
          {
            name: names.full,
            formerNames: map(names.former, ({ full }) => full),
            label,
          },
        ];
  });

  for (const dispute of indexFormerNames(holders).disputes) {
    findings.push(`In slot "${slot}", ${dispute}; leave one of them out`);
  }
}

/**
 * Reports what the entries of `slot` hold that its declaration does not take.
 */
export function checkSlot<Extension extends ExtensionShape>(
  slot: DeclaredSlot<Extension>,
  items: readonly LabelledEntry<Extension>[],
  kinds: OwnedKinds<Extension>,
): readonly string[] {
  const findings: string[] = [];

  for (const item of items) {
    checkEntry(slot, item, kinds, findings);
  }

  try {
    validateEntries(slot, items, findings);
  } catch (error) {
    findings.push(describeContractError(slot, error));
  }

  checkNames(slot, items, findings);

  return findings;
}
