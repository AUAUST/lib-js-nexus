import { getAtPath } from "#parts/options/utils/getAtPath.ts";
import { getMemberDeclaration } from "#parts/options/utils/getMemberDeclaration.ts";
import { getMerge } from "#parts/options/utils/getMerge.ts";
import { renderOptionPath } from "#parts/options/utils/renderOptionPath.ts";
import type { ObjectReading, OptionReading } from "#parts/options/apis";
import type { Declaration } from "#parts/options/ports";
import type {
  DeclarationEntries,
  OptionPath,
  Resolution,
} from "#parts/options/types";

/**
 * The reading of an option whose sources are combined into `input`, giving that
 * of each option it holds.
 */
export function createReading(
  declaration: Declaration<unknown, unknown, never>,
  input: unknown,
  resolution: Omit<Resolution<never>, "context">,
  origin: OptionReading<unknown, unknown, never>["origin"],
): ObjectReading<DeclarationEntries, unknown, unknown, never> {
  const { path } = resolution;

  function resolve(context: never): unknown {
    return declaration.resolve(input, { ...resolution, context });
  }

  function entry(key: string) {
    const member = getMemberDeclaration(getMerge(declaration), key);
    const memberPath = [...path, key];

    if (member === undefined) {
      throw new Error(`${renderOptionPath(memberPath)} is no declared option`);
    }

    function originWithin(below: OptionPath, item?: string) {
      return origin([key, ...below], item);
    }

    return createReading(
      member,
      getAtPath(input, [key]),
      { ...resolution, path: memberPath },
      originWithin,
    );
  }

  return {
    input,
    resolve,
    origin,
    entry,
  };
}
