import { isArray, isPlainObject } from "@auaust/toolkit";
import { entries, getOwn } from "@auaust/toolkit/object";

import type {
  EdgeDeclaration,
  FormerForm,
  PackageSource,
  SlotDeclaration,
} from "#parts/extensions/types";
import type { Package } from "#versions/contributions";

/**
 * The fields of an object, `true` where nothing here knows what a field holds.
 */
interface KnownFields {
  readonly [field: string]: true | KnownFields;
}

type FieldOf<Shape> = Shape extends unknown ? keyof Shape : never;

const packageFields: Readonly<Record<keyof Package, true>> = {
  name: true,
  version: true,
};

const sourceFields: Readonly<Record<keyof PackageSource, true>> = {
  path: true,
  key: true,
  flags: true,
};

const edgeFields: Readonly<Record<keyof EdgeDeclaration, true>> = {
  kinds: true,
};

const formerFields: Readonly<Record<keyof FormerForm, true>> = {
  entry: true,
  upgrade: true,
};

const slotFields: Readonly<
  Record<FieldOf<SlotDeclaration>, true | KnownFields>
> = {
  kind: true,
  formerNames: true,
  stages: true,
  edges: edgeFields,
  nameScope: true,
  loadedNames: true,
  packages: sourceFields,
  package: packageFields,
  version: true,
  entry: true,
  former: formerFields,
};

function listUnknown(
  value: unknown,
  known: true | KnownFields,
  path: string,
): readonly string[] {
  if (known === true) {
    return [];
  }

  if (isArray(value)) {
    return value.flatMap((item: unknown, index) => {
      return listUnknown(item, known, `${path}[${String(index)}]`);
    });
  }

  if (!isPlainObject(value)) {
    return [];
  }

  return entries(value).flatMap(([field, held]) => {
    const inner = getOwn(known, field);
    const name = path === "" ? field : `${path}.${field}`;

    return inner === undefined ? name : listUnknown(held, inner, name);
  });
}

/**
 * Names each field of a slot's declaration this copy of nexus does not know, at
 * any depth, each with the fields leading to it.
 */
export function listUnknownFields(
  declaration: SlotDeclaration,
): readonly string[] {
  return listUnknown(declaration, slotFields, "");
}
