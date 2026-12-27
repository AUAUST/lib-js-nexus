import { flatMap, map } from "@auaust/toolkit/array";

import { listSlotDeclarations } from "#parts/extensions/utils/listSlotDeclarations.ts";
import { listUnknownFields } from "#parts/extensions/utils/listUnknownFields.ts";
import type { ExtensionShape, RegistryFinding } from "#parts/extensions/types";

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
      return map(listUnknownFields(declaration), (field) => {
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
