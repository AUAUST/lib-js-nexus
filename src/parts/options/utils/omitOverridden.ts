import { isPlainObject } from "@auaust/toolkit";
import { entries, getOwn, record } from "@auaust/toolkit/object";

import { checkInput } from "#parts/options/utils/checkInput.ts";
import { getMemberDeclaration } from "#parts/options/utils/getMemberDeclaration.ts";
import { getMerge } from "#parts/options/utils/getMerge.ts";
import type { Declaration } from "#parts/options/ports";

function omitUnder(
  declaration: Declaration<unknown, unknown, never>,
  higher: readonly unknown[],
  value: unknown,
): unknown {
  const merge = getMerge(declaration);

  if (merge.kind === "reference") {
    return omitUnder(merge.target(), higher, value);
  }

  if (
    (merge.kind !== "object" && merge.kind !== "record") ||
    higher.every((other) => other === undefined)
  ) {
    return value;
  }

  if (!isPlainObject(value)) {
    return checkInput(declaration.schema, value).isValid ? value : undefined;
  }

  return record(
    entries(value).map(([key, member]) => {
      const declared = getMemberDeclaration(merge, key);

      const above = higher.map((other) => {
        return isPlainObject(other) ? getOwn(other, key) : undefined;
      });

      return [
        key,
        declared === undefined ? member : omitUnder(declared, above, member),
      ] as const;
    }),
  );
}

/**
 * `layers`, highest first, without each value but a plain object that a declared
 * object or record refuses and a higher layer overrides: it hides nothing.
 */
export function omitOverridden(
  declaration: Declaration<unknown, unknown, never>,
  layers: readonly unknown[],
): readonly unknown[] {
  const counted: unknown[] = [];

  for (const layer of layers) {
    counted.push(omitUnder(declaration, counted, layer));
  }

  return counted;
}
