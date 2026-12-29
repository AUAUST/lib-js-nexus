import { isPlainObject, isString } from "@auaust/toolkit";
import { isArray, map } from "@auaust/toolkit/array";
import { entries } from "@auaust/toolkit/object";

import { firstVersion } from "#versions/contributions/constants";
import { resolveForm, resolveFormerForm, type Form } from "#versions/forms";
import type {
  BucketSlotDeclaration,
  DeclaredSlot,
  EntryShape,
  ExtensionShape,
  ListSlotDeclaration,
} from "#parts/extensions/types";
import type { Contract } from "#versions/contributions";

function isNameList(value: unknown): boolean {
  return isArray(value) && value.every((name) => isString(name));
}

/**
 * Reads the entries of a slot stating no form, checking what the registry reads.
 */
const entryForm: Form<EntryShape> = {
  read(value) {
    if (!isPlainObject(value)) {
      return { issues: [{ message: "it is no object" }] };
    }

    const { name, stage, reads, produces }: Record<string, unknown> = value;

    const issues = [
      ...entries({ name, stage })
        .filter(([, stated]) => {
          return stated != null && !isString(stated);
        })
        .map(([field]) => {
          return { message: "it is no text", path: [field] };
        }),
      ...entries({ reads, produces })
        .filter(([, stated]) => {
          return stated != null && !isNameList(stated);
        })
        .map(([field]) => {
          return { message: "it is no list of names", path: [field] };
        }),
    ];

    return issues.length === 0 ? { value } : { issues };
  },
};

/**
 * Creates the contract the entries of a slot are read by.
 */
export function createSlotContract(
  {
    slot,
    owner,
    package: contractOwner,
  }: Pick<DeclaredSlot<ExtensionShape>, "slot" | "owner" | "package">,
  {
    version = firstVersion,
    entry,
    former = [],
  }: ListSlotDeclaration<unknown> | BucketSlotDeclaration<unknown>,
): Contract<EntryShape> {
  return {
    place: slot,
    owner: contractOwner ?? owner.package ?? { name: owner.name },
    version,
    // @debt a declaration read here has lost its entry type, so its form is cast back to give entries
    current: entry === undefined
      ? entryForm
      : (resolveForm(entry) as Form<EntryShape>),
    former: map(former, (stated) => {
      return resolveFormerForm(stated.entry, (value) => stated.upgrade(value));
    }),
  };
}
