import { isPlainObject, isString } from "@auaust/toolkit";
import { isArray, map } from "@auaust/toolkit/array";
import { entries } from "@auaust/toolkit/object";

import { describeContractError } from "#parts/extensions/utils/describeContractError.ts";
import { resolveAcceptedRange, type Contract } from "#versions/contributions";
import { firstVersion } from "#versions/contributions/constants";
import {
  resolveForm,
  resolveFormerForm,
  type Form,
  type FormSource,
} from "#versions/forms";
import type {
  BucketSlotDeclaration,
  DeclaredSlot,
  EntryShape,
  ExtensionShape,
  ListSlotDeclaration,
  SlotDeclaration,
} from "#parts/extensions/types";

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

type Opening<Extension extends ExtensionShape = ExtensionShape> = Pick<
  DeclaredSlot<Extension>,
  "slot" | "owner" | "package"
>;

function isPackage(value: unknown): boolean {
  return (
    isPlainObject(value) &&
    isString(value["name"]) &&
    isString(value["version"])
  );
}

function readOpening<Extension extends ExtensionShape>(
  slot: string,
  owner: Extension,
  { package: stated }: SlotDeclaration,
  findings: string[],
): Opening<Extension> {
  const isMalformed = stated !== undefined && !isPackage(stated);

  if (isMalformed) {
    findings.push(
      `Slot "${slot}" of ${owner.name} states a \`package\` that is no name and version`,
    );
  }

  return {
    slot,
    owner,
    package: isMalformed ? undefined : stated,
  };
}

function createContract(
  { slot, owner, package: contractOwner }: Opening,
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

type Reader = Pick<DeclaredSlot<unknown>, "contract" | "validator">;

function readUnversioned(entry: FormSource<unknown> | undefined): Reader {
  return {
    contract: undefined,
    validator: entry === undefined ? undefined : resolveForm(entry),
  };
}

function readVersions(
  opening: Opening,
  declaration: Parameters<typeof createContract>[1],
  findings: string[],
): Reader {
  const contract = createContract(opening, declaration);

  try {
    resolveAcceptedRange(contract);
  } catch (error) {
    findings.push(describeContractError(opening, error));
  }

  return { contract, validator: undefined };
}

/**
 * Reads the declaration of `slot`, adding to `findings` what its kind does not
 * take and what no contribution can be read by.
 */
export function readSlot<Extension extends ExtensionShape>(
  slot: string,
  owner: Extension,
  declaration: SlotDeclaration,
  findings: string[],
): DeclaredSlot<Extension> {
  const { kind = "list" }: { readonly kind?: string } = declaration;

  if (!["list", "bucket", "hook"].includes(kind)) {
    findings.push(
      `Slot "${slot}" of ${owner.name} is of kind "${kind}", which this copy of nexus does not know`,
    );
  }

  const opening = readOpening(slot, owner, declaration, findings);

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

    if (
      declaration.kind === "hook" &&
      ("version" in declaration || "former" in declaration)
    ) {
      findings.push(
        `Slot "${slot}" of ${owner.name} declares a version or former forms, which a hook's functions cannot carry`,
      );
    }

    return {
      ...opening,
      formerNames: declaration.formerNames ?? [],
      policy: declaration.kind,
      stages: undefined,
      edges: false,
      nameScope: undefined,
      ...(declaration.kind === "bucket"
        ? readVersions(opening, declaration, findings)
        : readUnversioned(declaration.entry)),
    };
  }

  const { stages, edges = false, nameScope, packages, entry } = declaration;

  const takesModules = packages !== undefined && packages.key === undefined;

  if (
    packages !== undefined &&
    owner.package === undefined &&
    declaration.package === undefined
  ) {
    findings.push(
      `Slot "${slot}" of ${owner.name} is open to packages, but its owner states no \`package\` to name in their errors`,
    );
  }

  if (takesModules && ("version" in declaration || "former" in declaration)) {
    findings.push(
      `Slot "${slot}" of ${owner.name} declares a version or former forms, which a package's module cannot carry; give its \`packages\` a \`key\``,
    );
  }

  for (const [index, stage] of (stages ?? []).entries()) {
    if (stages?.indexOf(stage) !== index) {
      findings.push(
        `Slot "${slot}" of ${owner.name} declares stage "${stage}" twice`,
      );
    }
  }

  return {
    ...opening,
    formerNames: declaration.formerNames ?? [],
    policy: "list",
    stages,
    edges,
    nameScope,
    ...(takesModules
      ? readUnversioned(entry)
      : readVersions(opening, declaration, findings)),
  };
}
