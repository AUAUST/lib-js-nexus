import { flatMap, map } from "@auaust/toolkit/array";
import { keys } from "@auaust/toolkit/object";

import { listSlotDeclarations } from "#parts/extensions/utils/listSlotDeclarations.ts";
import type {
  ExtensionShape,
  RegistryFinding,
  SlotDeclaration,
} from "#parts/extensions/types";

// @debt only a declaration's own fields are compared: one unknown in its `packages`, `edges` or `former` passes unreported
const knownFields: Readonly<
  Record<
    SlotDeclaration extends infer Declaration
      ? Declaration extends unknown
        ? keyof Declaration
        : never
      : never,
    true
  >
> = {
  kind: true,
  formerNames: true,
  stages: true,
  edges: true,
  nameScope: true,
  loadedNames: true,
  packages: true,
  version: true,
  entry: true,
  former: true,
};

function createFinding(
  kind: RegistryFinding["kind"],
  source: string,
  subject: readonly string[],
  reason: string,
): RegistryFinding {
  return {
    key: JSON.stringify([kind, source, ...subject]),
    kind,
    severity: "warning",
    source,
    reason,
    message: `${source}: ${reason}.`,
  };
}

/**
 * Reports what an extension states that nothing here reads.
 */
export function observeExtension(
  extension: ExtensionShape,
  {
    ignoresUnread,
  }: {
    /**
     * Whether the project takes nothing of it but what it names.
     */
    ignoresUnread: boolean;
  },
): readonly RegistryFinding[] {
  const { name, unread = [] } = extension;

  const undeclared = flatMap(
    listSlotDeclarations([extension]),
    ([slot, declaration]) => {
      const unknown = keys(declaration).filter((field) => {
        return !Object.hasOwn(knownFields, field);
      });

      return map(unknown, (field) => {
        return createFinding(
          "undeclared",
          name,
          [slot, field],
          `its slot "${slot}" declares \`${field}\`, which this copy of nexus does not know and ignores`,
        );
      });
    },
  );

  return [
    ...undeclared,
    ...map(ignoresUnread ? [] : unread, (key) => {
      return createFinding(
        "unread",
        name,
        [key],
        `it states ${key}, which no slot or flag reads`,
      );
    }),
  ];
}
