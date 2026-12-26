import type { RegisteredEntry } from "#parts/extensions/types/RegisteredEntry.ts";

/**
 * What a name refers to among the entries of a slot.
 */
export type NameResolution<Extension, Entry> =
  | {
      readonly status: "known";
      readonly contribution: RegisteredEntry<Extension, Entry>;
      /**
       * The entry's current name, `<scope>/<name>` where the slot scopes names,
       * when the name asked for is a former one.
       */
      readonly renamedTo: string | undefined;
      /**
       * Whether the project's choices leave the entry out.
       */
      readonly isLeftOut: boolean;
    }
  | {
      readonly status: "ambiguous";
      /**
       * The `<scope>/<name>` of each entry the name may refer to.
       */
      readonly candidates: readonly string[];
    }
  | {
      readonly status: "unknown";
      /**
       * The current name likely meant, `undefined` when none is close.
       */
      readonly closest: string | undefined;
    };
