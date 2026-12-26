import { suggestName } from "#parts/extensions/names";
import type { ExtensionShape } from "#parts/extensions/types";

/**
 * Creates what reads of a registry ask of activation, which is evaluated once
 * per extension on each read.
 */
export function createActivation<Extension extends ExtensionShape, Scope>(
  extensions: readonly Extension[],
  {
    isActive: evaluateActivation,
    explainInactive,
    currentExtensions,
  }: {
    isActive(extension: Extension, scope: Scope): boolean | Promise<boolean>;
    explainInactive?(extension: Extension): string | undefined;
    /**
     * The current name of each former one.
     */
    currentExtensions: ReadonlyMap<string, string>;
  },
): {
  /**
   * The extension going by `name`, or that did.
   *
   * @throws When there is none.
   */
  named(name: string): Extension;
  /**
   * Why an extension is inactive, to end an error with; empty when unknown.
   */
  explain(extension: Extension): string;
  /**
   * The active ones among `roots`.
   *
   * @throws When an active one requires, directly or not, an inactive one.
   */
  activate(
    roots: readonly Extension[],
    scope: Scope,
  ): Promise<ReadonlySet<Extension>>;
} {
  const names = new Map(
    extensions.map((extension) => [extension.name, extension]),
  );

  function named(name: string): Extension {
    const extension = names.get(currentExtensions.get(name) ?? name);

    if (extension === undefined) {
      throw new Error(
        `Unknown extension "${name}"${suggestName(name, [...names.keys()])}`,
      );
    }

    return extension;
  }

  function explain(extension: Extension): string {
    const explanation = explainInactive?.(extension);

    return explanation === undefined ? "" : `: ${explanation}`;
  }

  async function activate(
    roots: readonly Extension[],
    scope: Scope,
  ): Promise<ReadonlySet<Extension>> {
    const evaluations = new Map<Extension, Promise<boolean>>();
    const visited = new Set<Extension>();
    const active = new Set<Extension>();
    const failures: string[] = [];

    function evaluateOnce(extension: Extension): Promise<boolean> {
      const evaluation = (
        evaluations.get(extension) ??
        Promise.resolve(evaluateActivation(extension, scope))
      );

      evaluations.set(extension, evaluation);

      return evaluation;
    }

    async function visit(extension: Extension): Promise<void> {
      if (visited.has(extension)) {
        return;
      }

      visited.add(extension);

      for (const required of extension.requires ?? []) {
        const dependency = named(required);

        if (await evaluateOnce(dependency)) {
          await visit(dependency);
        } else {
          failures.push(
            `${extension.name} requires ${required}, which is inactive${explain(dependency)}`,
          );
        }
      }
    }

    for (const root of roots) {
      if (!(await evaluateOnce(root))) {
        continue;
      }

      active.add(root);

      await visit(root);
    }

    if (failures.length > 0) {
      throw new Error(failures.join("\n"));
    }

    return active;
  }

  return {
    named,
    explain,
    activate,
  };
}
