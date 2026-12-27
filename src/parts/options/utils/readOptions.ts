import { OptionsError } from "#parts/options/errors/OptionsError.ts";
import { checkInput } from "#parts/options/utils/checkInput.ts";
import { createFinding } from "#parts/options/utils/createFinding.ts";
import { createReading } from "#parts/options/utils/createReading.ts";
import { findMistakes } from "#parts/options/utils/findMistakes.ts";
import { getMerge } from "#parts/options/utils/getMerge.ts";
import { isUnderPath } from "#parts/options/utils/isUnderPath.ts";
import { judgeStanding } from "#parts/options/utils/judgeStanding.ts";
import { listUnstated } from "#parts/options/utils/listUnstated.ts";
import { mergeLayers } from "#parts/options/utils/mergeLayers.ts";
import { traceOrigin } from "#parts/options/utils/traceOrigin.ts";
import { upgradeSources } from "#parts/options/utils/upgradeSources.ts";
import { renderPackage } from "#versions/contributions";
import type { ObjectReading, OptionReading } from "#parts/options/apis";
import type { Declaration } from "#parts/options/ports";
import type {
  DeclarationEntries,
  Finding,
  NestedDeclaration,
  OptionPath,
  ReadingOf,
  ReadingOptions,
  SourcedValue,
} from "#parts/options/types";

/**
 * Reads an option from every source giving it a value, each brought first to the
 * option's current names and forms.
 *
 * @throws {OptionsError} Listing each value that counts and is invalid or cannot
 * be upgraded, and each missing one, with its option and source.
 * @stable
 */
export function readOptions<Source extends NestedDeclaration>(
  declaration: Source,
  options: ReadingOptions,
): ReadingOf<Source>;
/**
 * Reads an option from every source giving it a value, each brought first to the
 * option's current names and forms.
 *
 * @throws {OptionsError} Listing each value that counts and is invalid or cannot
 * be upgraded, and each missing one, with its option and source.
 * @stable
 */
export function readOptions<Input, Output, Context>(
  declaration: Declaration<Input, Output, Context>,
  options: ReadingOptions,
): OptionReading<Input, Output, Context>;
export function readOptions(
  declaration: Declaration<unknown, unknown, never>,
  { owner, path: root = [], sources: written, report }: ReadingOptions,
): ObjectReading<DeclarationEntries, unknown, unknown, never> {
  const { schema } = declaration;
  const merge = getMerge(declaration);

  const tool = renderPackage(owner);

  const sources = upgradeSources(declaration, {
    owner: tool,
    root,
    sources: written,
  });

  const values = sources.map(({ value }) => value);

  const sourced = sources.map(({ name, kind, value }): SourcedValue => {
    return {
      value,
      origin: { kind, source: name },
    };
  });

  const reported = new Set<string>();

  function reportOnce(finding: Finding): void {
    if (reported.has(finding.key)) {
      return;
    }

    reported.add(finding.key);

    report(finding);
  }

  function origin(path: OptionPath, item?: string) {
    return traceOrigin(merge, sourced, path, item);
  }

  /**
   * The source setting the option at `path`, otherwise the one to state it in.
   */
  function locateWithin(path: OptionPath): string {
    for (let length = path.length; length >= 0; length -= 1) {
      const found = origin(path.slice(0, length));

      if (found.kind !== "declaration") {
        return found.source;
      }
    }

    return sources.find(({ kind }) => kind === "statement")?.name ?? owner.name;
  }

  function locate(path: OptionPath): string {
    return locateWithin(path.slice(root.length));
  }

  const combined = mergeLayers(merge, values, {
    path: root,
    locate,
    report: reportOnce,
  });

  const checked = checkInput(schema, combined);

  const upgrades = sources.flatMap(({ findings, value }, index) => {
    const higher = sources.slice(0, index).map((source) => source.value);

    return findings.map((finding): Finding => {
      const { kind, source, option, reason } = finding;
      const path = option.slice(root.length);

      return (kind === "stopped" || kind === "misupgraded") &&
        judgeStanding(merge, higher, value, path) === "hidden"
        ? createFinding(
            "overridden",
            source,
            option,
            `is overridden by ${locateWithin(path)}, but ${reason}`,
          )
        : finding;
    });
  });

  const mistakes = findMistakes(checked.isValid ? [] : checked.issues, {
    schema,
    merge,
    combined,
    sources,
    root,
    locate: locateWithin,
  }).filter(({ source, option }) => {
    return !sources.some(({ name, refused }) => {
      return (
        name === source &&
        refused.some((left) => {
          return isUnderPath(option, left);
        })
      );
    });
  });

  const met = [...upgrades, ...mistakes];
  const refusals = met.filter(({ severity }) => severity === "refusal");

  for (const finding of met) {
    if (finding.severity !== "refusal") {
      reportOnce(finding);
    }
  }

  if (!checked.isValid || refusals.length > 0) {
    throw new OptionsError(`options of ${tool}`, refusals);
  }

  const { value: input } = checked;

  const unstated = listUnstated(
    merge,
    input,
    sources
      .filter(({ kind }) => kind === "statement")
      .map(({ value }) => value),
    root,
  );

  return createReading(
    declaration,
    input,
    {
      path: root,
      unstated,
      locate,
      report: reportOnce,
    },
    origin,
  );
}
