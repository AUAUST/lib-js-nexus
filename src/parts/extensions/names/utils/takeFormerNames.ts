import { isArray, isObject, isPlainObject, isString } from "@auaust/toolkit";

interface Taken {
  readonly entry: unknown;
  readonly formerNames: readonly string[] | undefined;
  readonly isMalformed: boolean;
}

function isNameList(value: unknown): value is readonly string[] {
  return isArray(value) && value.every((name) => isString(name));
}

function takeFrom(entry: unknown): Taken {
  if (!isObject(entry) || !("formerNames" in entry)) {
    return {
      entry,
      formerNames: undefined,
      isMalformed: false,
    };
  }

  const { formerNames, ...rest } = entry;
  const unnamed: unknown = isPlainObject(entry) ? rest : entry;

  return isNameList(formerNames)
    ? {
        entry: unnamed,
        formerNames,
        isMalformed: false,
      }
    : {
        entry: unnamed,
        formerNames: undefined,
        isMalformed: formerNames !== undefined,
      };
}

/**
 * Parts what is contributed to a slot from the `formerNames` its entries state,
 * which no form knows; a class instance keeps its own, copying losing methods.
 */
export function takeFormerNames(contributed: unknown): {
  /**
   * The contribution, its entries without the field.
   */
  readonly contributed: unknown;
  /**
   * The names each entry states, by its position.
   */
  readonly formerNames: readonly (readonly string[] | undefined)[];
  /**
   * The positions of the entries stating something else than a list of names.
   */
  readonly malformed: readonly number[];
} {
  const isWrapped = !isArray(contributed) && isPlainObject(contributed);

  const written: unknown = isWrapped
    ? Reflect.get(contributed, "entries")
    : contributed;

  if (!isArray(written)) {
    return {
      contributed,
      formerNames: [],
      malformed: [],
    };
  }

  const taken = written.map((entry: unknown) => takeFrom(entry));
  const list = taken.map(({ entry }) => entry);

  return {
    contributed: isWrapped ? { ...contributed, entries: list } : list,
    formerNames: taken.map(({ formerNames }) => formerNames),
    malformed: [...taken.keys()].filter((position) => {
      return taken[position]?.isMalformed;
    }),
  };
}
