import type { StandardSchemaV1 } from "@standard-schema/spec";

import { isMethod, isObject, isPromise } from "@auaust/toolkit";
import { assemble } from "@auaust/toolkit/array";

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

function checkEntry<Extension extends ExtensionShape>(
  { slot, policy, stages, edges }: DeclaredSlot<Extension>,
  { contribution: { entry }, label }: LabelledEntry<Extension>,
  kinds: OwnedKinds<Extension>,
  findings: string[],
): void {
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

  if (policy === "bucket" && entry.name == null) {
    findings.push(
      `${label} in slot "${slot}" has no name, which a bucket requires`,
    );
  }

  if (policy === "hook" && !isMethod(entry, "load")) {
    findings.push(`${label} in hook slot "${slot}" has no load function`);
  }
}

function formatPath(path: StandardSchemaV1.Issue["path"]): string {
  const keys = (path ?? []).map((segment) => {
    return String(isObject(segment) ? segment.key : segment);
  });

  return keys.length === 0 ? "" : ` at ${keys.join(".")}`;
}

function validateEntries<Extension extends ExtensionShape>(
  { slot, owner, validator }: DeclaredSlot<Extension>,
  items: readonly LabelledEntry<Extension>[],
  findings: string[],
): void {
  if (validator === undefined) {
    return;
  }

  for (const { contribution, label } of items) {
    const result = validator["~standard"].validate(contribution.entry);

    if (isPromise(result)) {
      void result;

      findings.push(
        `Slot "${slot}" of ${owner.name} validates entries asynchronously, which collection cannot`,
      );

      return;
    }

    for (const { message, path } of result.issues ?? []) {
      findings.push(
        `${label} in slot "${slot}": ${message}${formatPath(path)}`,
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

  validateEntries(slot, items, findings);
  checkNames(slot, items, findings);

  return findings;
}
