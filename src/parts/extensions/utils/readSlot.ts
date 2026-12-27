import { isPlainObject, isString } from "@auaust/toolkit";
import { isArray, map } from "@auaust/toolkit/array";
import { entries } from "@auaust/toolkit/object";

import { describeContractError } from "#parts/extensions/utils/describeContractError.ts";
import { resolveAcceptedRange, type Contract } from "#versions/contributions";
import { firstVersion } from "#versions/contributions/constants";
import { resolveForm, type Form, type FormSource } from "#versions/forms";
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

function createContract(
  slot: string,
  owner: ExtensionShape,
  {
    version = firstVersion,
    entry,
    former = [],
  }: ListSlotDeclaration<unknown> | BucketSlotDeclaration<unknown>,
): Contract<EntryShape> {
  return {
    place: slot,
    owner: owner.package ?? { name: owner.name },
    version,
    // @debt a declaration read here has lost its entry type, so its form is cast back to give entries
    current: entry === undefined
      ? entryForm
      : (resolveForm(entry) as Form<EntryShape>),
    former: map(former, (stated) => {
      const form = resolveForm(stated.entry);

      return {
        read: (value: unknown) => form.read(value),
        // @debt an upgrade that throws ends the load with its own error, naming neither package nor slot
        upgrade: (value: unknown) => stated.upgrade(value),
      };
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
  slot: string,
  owner: ExtensionShape,
  declaration: Parameters<typeof createContract>[2],
  findings: string[],
): Reader {
  const contract = createContract(slot, owner, declaration);

  try {
    resolveAcceptedRange(contract);
  } catch (error) {
    findings.push(describeContractError(slot, owner, error));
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
      slot,
      owner,
      formerNames: declaration.formerNames ?? [],
      policy: declaration.kind,
      stages: undefined,
      edges: false,
      nameScope: undefined,
      ...(declaration.kind === "bucket"
        ? readVersions(slot, owner, declaration, findings)
        : readUnversioned(declaration.entry)),
    };
  }

  const { stages, edges = false, nameScope, packages, entry } = declaration;

  const takesModules = packages !== undefined && packages.key === undefined;

  if (packages !== undefined && owner.package === undefined) {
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
    slot,
    owner,
    formerNames: declaration.formerNames ?? [],
    policy: "list",
    stages,
    edges,
    nameScope,
    ...(takesModules
      ? readUnversioned(entry)
      : readVersions(slot, owner, declaration, findings)),
  };
}
