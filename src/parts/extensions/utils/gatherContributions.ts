import { map } from "@auaust/toolkit/array";
import { entries } from "@auaust/toolkit/object";

import { readContributed } from "#parts/extensions/utils/readContributed.ts";
import { registerEntry } from "#parts/extensions/utils/registerEntry.ts";
import { suggestName } from "#versions/names";
import type {
  EntryShape,
  ExtensionShape,
  LabelledEntry,
} from "#parts/extensions/types";

function listUnmetRequirements(
  { name, requires }: ExtensionShape,
  registered: ReadonlySet<string>,
): readonly string[] {
  return (requires ?? [])
    .filter((required) => !registered.has(required))
    .map((required) => {
      return `${name} requires ${required}, which is not registered${suggestName(required, [...registered])}`;
    });
}

/**
 * Gathers what `extensions` contribute, by slot, in registration order, reporting
 * each slot none of them owns and each requirement not met.
 */
export function gatherContributions<Extension extends ExtensionShape>(
  extensions: readonly Extension[],
  slots: ReadonlyMap<string, unknown>,
  formerNames: ReadonlyMap<EntryShape, readonly string[]>,
): {
  readonly gathered: ReadonlyMap<string, readonly LabelledEntry<Extension>[]>;
  readonly findings: readonly string[];
} {
  const names = new Set(map(extensions, ({ name }) => name));
  const findings: string[] = [];
  const items: (LabelledEntry<Extension> & { readonly slot: string })[] = [];

  for (const extension of extensions) {
    findings.push(...listUnmetRequirements(extension, names));

    for (const [slot, contributed] of entries(readContributed(extension))) {
      if (!slots.has(slot)) {
        findings.push(
          `${extension.name} contributes to slot "${slot}", which no extension owns${suggestName(slot, [...slots.keys()])}`,
        );

        continue;
      }

      for (const [index, entry] of contributed.entries()) {
        items.push({
          slot,
          contribution: registerEntry(entry, extension, formerNames),
          label: entry.name == null
            ? `${extension.name}'s entry ${index}`
            : `"${entry.name}" from ${extension.name}`,
        });
      }
    }
  }

  return { gathered: Map.groupBy(items, ({ slot }) => slot), findings };
}
