import { assemble } from "@auaust/toolkit/array";
import { freeze } from "@auaust/toolkit/object";

import { createActivation } from "#parts/extensions/utils/createActivation.ts";
import { createSlotReads } from "#parts/extensions/utils/createSlotReads.ts";
import type { Registry } from "#parts/extensions/apis";
import type {
  DeclarationOf,
  ExtensionShape,
  Finding,
  KindOf,
  OwnedDeclaration,
  OwnedKinds,
} from "#parts/extensions/types";

export function createRegistry<Extension extends ExtensionShape, Scope>(
  {
    extensions,
    kinds,
    findings,
    ...slots
  }: {
    extensions: readonly Extension[];
    kinds: OwnedKinds<Extension>;
    findings: readonly Finding[];
  } & Parameters<typeof createSlotReads<Extension, Scope>>[0],
  options: Parameters<typeof createActivation<Extension, Scope>>[1],
): Registry<Extension, Scope> {
  const activation = createActivation(extensions, options);

  const met = new Map<string, Finding>();

  function report(finding: Finding): void {
    if (!met.has(finding.key)) {
      met.set(finding.key, finding);
    }
  }

  for (const finding of findings) {
    report(finding);
  }

  function owner(kind: KindOf<Extension>, key: string): Extension | undefined {
    return kinds.get(kind)?.get(key)?.owner;
  }

  // @debt the per-kind maps erase each kind's declaration type, so reads cast them back
  function get<Kind extends KindOf<Extension>>(
    kind: Kind,
    key: string,
  ): DeclarationOf<Extension, Kind> | undefined {
    return kinds.get(kind)?.get(key)?.declaration as
      DeclarationOf<Extension, Kind> | undefined;
  }

  function list<Kind extends KindOf<Extension>>(
    kind: Kind,
  ): readonly OwnedDeclaration<Extension, DeclarationOf<Extension, Kind>>[] {
    const declarations = assemble(kinds.get(kind)?.values());

    return freeze(
      declarations as OwnedDeclaration<
        Extension,
        DeclarationOf<Extension, Kind>
      >[],
    );
  }

  async function isActive(name: string, scope: Scope): Promise<boolean> {
    const extension = activation.named(name);

    const active = await activation.activate([extension], scope);

    return active.has(extension);
  }

  return freeze({
    extensions: freeze([...extensions]),
    get findings() {
      return freeze([...met.values()]);
    },
    owner,
    get,
    list,
    ...createSlotReads(slots, { ...activation, report }),
    isActive,
  });
}
