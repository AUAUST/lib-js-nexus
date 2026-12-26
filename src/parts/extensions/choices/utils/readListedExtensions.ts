import { isArray, isString } from "@auaust/toolkit";
import { flatMap, isNonEmptyArray } from "@auaust/toolkit/array";
import { entries } from "@auaust/toolkit/object";

import { everyName } from "#parts/extensions/choices/constants";
import type {
  ListedExtensions,
  ListedOption,
  PackageName,
  Renamable,
  StatedChoice,
} from "#parts/extensions/types";

type NestedOption<Extension> =
  | ListedOption<Extension>
  | readonly NestedOption<Extension>[];

interface Listed<Extension> {
  readonly option: ListedOption<Extension>;
  readonly path: string;
}

// @debt toolkit's `isArray` narrows to `any[]`, which a readonly list is not assignable to, so a local guard restates it
function isList<Extension>(
  option: NestedOption<Extension>,
): option is readonly NestedOption<Extension>[] {
  return isArray(option);
}

interface Named extends Renamable {
  readonly name: string;
}

function isExtension<Extension extends Named>(
  option: ListedOption<Extension>,
): option is Extension {
  return !isString(option) && isString(option.name);
}

function flatten<Extension>(
  option: NestedOption<Extension>,
  path: string,
): readonly Listed<Extension>[] {
  if (!isList(option)) {
    return [{ option, path }];
  }

  return option.flatMap((nested, index) => {
    return flatten(nested, `${path}[${index}]`);
  });
}

/**
 * What `option`, the `extensions` of the config `source`, lists and takes of
 * each library; a choice lists the package it names unless already registered.
 *
 * @throws {Error} Two choices state one library.
 */
export function readListedExtensions<Extension extends Named>(
  option: NestedOption<Extension>,
  {
    source,
    builtins,
  }: {
    /**
     * The config stating the option, named in errors.
     */
    source: string;
    /**
     * The extensions registered without being listed.
     */
    builtins: Iterable<Named>;
  },
): ListedExtensions<Extension> {
  const listed = flatten(option, "extensions");

  const registered = new Set<string>();

  function register({ name, formerNames = [] }: Named): void {
    for (const known of [name, ...formerNames]) {
      registered.add(known);
    }
  }

  for (const builtin of builtins) {
    register(builtin);
  }

  for (const { option: stated } of listed) {
    if (isString(stated)) {
      registered.add(stated);
    } else if (isExtension<Extension>(stated)) {
      register(stated);
    }
  }

  const choices = new Map<string, StatedChoice>();
  const findings: string[] = [];

  const extensions = flatMap(
    listed,
    ({ option: stated, path }): readonly (Extension | PackageName)[] => {
      if (isString(stated) || isExtension<Extension>(stated)) {
        return [stated];
      }

      return flatMap(entries(stated), ([name, choice]) => {
        if (choice === undefined) {
          return [];
        }

        const statement = `${path}["${name}"]`;

        const first = choices.get(name);

        if (first !== undefined) {
          findings.push(
            `${first.statement} and ${statement} both state what to take of "${name}"; join them in one`,
          );

          return [];
        }

        choices.set(name, { statement, choice });

        return name === everyName || registered.has(name) ? [] : [name];
      });
    },
  );

  if (isNonEmptyArray(findings)) {
    throw new Error(
      `Invalid extensions config in ${source}:\n${findings.join("\n")}`,
    );
  }

  return { extensions, choices };
}
