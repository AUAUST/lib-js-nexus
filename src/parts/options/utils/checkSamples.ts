import { isPlainObject } from "@auaust/toolkit";

import { OptionsError } from "#parts/options/errors/OptionsError.ts";
import { getMerge } from "#parts/options/utils/getMerge.ts";
import { readOptions } from "#parts/options/utils/readOptions.ts";
import type { Declaration } from "#parts/options/ports";
import type { Finding } from "#parts/options/types";

const plantedField = "plantedByCheckSamples";

function readSample<Input, Output, Context>(
  declaration: Declaration<Input, Output, Context>,
  value: unknown,
  name: string,
): {
  readonly findings: readonly Finding[];
  /**
   * The position of the former form the sample is in, if any.
   */
  readonly form: number | undefined;
} {
  const findings: Finding[] = [];

  const upgraded: number[] = [];

  const observed: typeof declaration = {
    ...declaration,
    former: declaration.former?.map(({ schema, upgrade }, position) => {
      return {
        schema,
        upgrade(written, path) {
          upgraded.push(position);

          return upgrade(written, path);
        },
      };
    }),
  };

  try {
    readOptions(observed, {
      owner: {
        name: "the tool",
      },
      sources: [
        {
          name,
          kind: "statement",
          value,
        },
      ],
      report(finding) {
        findings.push(finding);
      },
    });
  } catch (error) {
    if (!(error instanceof OptionsError)) {
      throw error;
    }

    findings.push(...error.findings);
  }

  return { findings, form: upgraded[0] };
}

function checkSample<Input, Output, Context>(
  declaration: Declaration<Input, Output, Context>,
  sample: unknown,
  name: string,
): {
  readonly form: number | undefined;
  readonly failures: readonly string[];
} {
  const { findings, form } = readSample(declaration, sample, name);

  const failures = findings
    .filter(({ kind }) => {
      return kind !== "upgraded" && kind !== "renamed" && kind !== "stopped";
    })
    .map(({ message }) => message);

  // @debt a field planted in a former record, whose keys are data, is refused as one of its members would be
  if (
    failures.length > 0 ||
    form === undefined ||
    !isPlainObject(sample) ||
    getMerge(declaration).kind !== "object"
  ) {
    return { form, failures };
  }

  const planted = readSample(
    declaration,
    { ...sample, [plantedField]: true },
    name,
  );

  const isNamed = planted.findings.some(({ kind, option }) => {
    return kind === "unknown" && option.at(-1) === plantedField;
  });

  return {
    form,
    failures: isNamed
      ? []
      : [
          `${name}: former form ${form + 1} does not name a field unknown to it: its schema must read the value and leave that field out`,
        ],
  };
}

/**
 * Checks that an option reads each of its former forms and names what they do not
 * know, for its author's tests. An upgrade stopping for a fact it lacks passes.
 *
 * @param declaration - The option stating the former forms.
 * @param samples - Values as users wrote them, one or more per former form,
 * never edited once released.
 * @returns What fails, one sentence each; none when every sample reads whole.
 * @throws {ContractError} When a schema of a former form validates asynchronously.
 * @stable
 */
export function checkSamples<Input, Output, Context>(
  declaration: Declaration<Input, Output, Context>,
  samples: readonly unknown[],
): readonly string[] {
  const checked = samples.map((sample, index) => {
    return checkSample(declaration, sample, `sample ${index + 1}`);
  });

  const sampled = new Set(checked.map(({ form }) => form));

  const missing = Array.from(declaration.former ?? [], (_, position) => {
    return position;
  })
    .filter((position) => !sampled.has(position))
    .map((position) => {
      return `former form ${position + 1} has no sample read as it`;
    });

  return [...missing, ...checked.flatMap(({ failures }) => failures)];
}
