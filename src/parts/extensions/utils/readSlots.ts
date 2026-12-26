import { map } from "@auaust/toolkit/array";

import type {
  DeclaredSlot,
  ExtensionShape,
  OwnedKinds,
  SlotDeclaration,
} from "#parts/extensions/types";

function readSlot<Extension extends ExtensionShape>(
  slot: string,
  owner: Extension,
  declaration: SlotDeclaration,
  findings: string[],
): DeclaredSlot<Extension> {
  if (declaration.kind === "hook" || declaration.kind === "bucket") {
    if (
      "stages" in declaration ||
      "edges" in declaration ||
      "nameScope" in declaration ||
      "loadedNames" in declaration ||
      "packages" in declaration
    ) {
      findings.push(
        `Slot "${slot}" of ${owner.name} declares stages, edges, a name scope, loaded names or packages, which only a list slot can`,
      );
    }

    return {
      slot,
      owner,
      policy: declaration.kind,
      stages: undefined,
      edges: false,
      nameScope: undefined,
      validator: declaration.entry,
    };
  }

  const { stages, edges = false, nameScope, entry } = declaration;

  for (const [index, stage] of (stages ?? []).entries()) {
    if (stages?.indexOf(stage) !== index) {
      findings.push(
        `Slot "${slot}" of ${owner.name} declares stage "${stage}" twice`,
      );
    }
  }

  return {
    slot,
    owner,
    policy: "list",
    stages,
    edges,
    nameScope,
    validator: entry,
  };
}

/**
 * Reads each slot declared, by name, reporting what its kind does not take.
 */
export function readSlots<Extension extends ExtensionShape>(
  kinds: OwnedKinds<Extension>,
): {
  readonly slots: ReadonlyMap<string, DeclaredSlot<Extension>>;
  readonly findings: readonly string[];
} {
  const findings: string[] = [];

  const slots = map(
    [...(kinds.get("slots")?.values() ?? [])],
    ({ key, declaration, owner }) => {
      // @debt the per-kind map erases a slot's declaration type, so it is cast back
      const slot = readSlot(
        key,
        owner,
        declaration as SlotDeclaration,
        findings,
      );

      return [key, slot] as const;
    },
  );

  return { slots: new Map(slots), findings };
}
