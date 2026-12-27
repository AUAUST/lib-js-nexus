import { OptionsError } from "#parts/options/errors/OptionsError.ts";
import { checkInput } from "#parts/options/utils/checkInput.ts";
import { findMistakes } from "#parts/options/utils/findMistakes.ts";
import { listUnstated } from "#parts/options/utils/listUnstated.ts";
import { mergeLayers } from "#parts/options/utils/mergeLayers.ts";
import { traceOrigin } from "#parts/options/utils/traceOrigin.ts";
import type { OptionReading } from "#parts/options/apis";
import type { Declaration } from "#parts/options/ports";
import type {
  Finding,
  LayerMerge,
  OptionPath,
  OptionSource,
  SourcedValue,
} from "#parts/options/types";
import type { Package } from "#versions/contributions";

/**
 * Reads an option from every source giving it a value.
 *
 * @throws {OptionsError} Listing each invalid value that counts and each missing
 * one, with its option and source.
 * @stable
 */
export function readOptions<Input, Output, Context>(
  declaration: Declaration<Input, Output, Context>,
  {
    owner,
    path: root = [],
    sources,
    report,
  }: {
    /**
     * The tool whose options they are, as errors name it.
     */
    owner: Package;
    /**
     * Where the option stands among the tool's, for messages.
     *
     * @default []
     */
    path?: OptionPath;
    /**
     * What gives the option a value, highest precedence first.
     */
    sources: readonly OptionSource[];
    /**
     * Receives each warning once, those met at resolving included.
     */
    report(this: void, finding: Finding): void;
  },
): OptionReading<Input, Output, Context> {
  const { schema, merge = { kind: "replace" } }: {
    schema: typeof declaration.schema;
    merge?: LayerMerge;
  } = declaration;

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

  const mistakes = findMistakes(checked.isValid ? [] : checked.issues, {
    schema,
    merge,
    combined,
    sources,
    root,
    locate: locateWithin,
  });

  for (const mistake of mistakes) {
    if (mistake.severity === "warning") {
      reportOnce(mistake);
    }
  }

  if (!checked.isValid) {
    const { name, version } = owner;

    throw new OptionsError(
      `options of ${version === undefined ? name : `${name} ${version}`}`,
      mistakes.filter(({ severity }) => severity === "refusal"),
    );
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

  function resolve(context: Context): Output {
    return declaration.resolve(input, {
      context,
      path: root,
      unstated,
      locate,
      report: reportOnce,
    });
  }

  return {
    input,
    resolve,
    origin,
  };
}
