import type { Issue } from "#versions/forms/types/Issue.ts";
import type { MissingFact } from "#versions/forms/types/MissingFact.ts";
import type { UnreadFields } from "#versions/forms/types/UnreadFields.ts";

/**
 * What became of a value on its way to the current form, with the fields met
 * and not read until there.
 */
export type Outcome<Value> = UnreadFields &
  (
    | { readonly status: "read"; readonly value: Value }
    | {
        /**
         * `misupgraded` when an upgrade gave what the next form cannot read.
         */
        readonly status: "unreadable" | "misupgraded";
        readonly issues: readonly Issue[];
      }
    | {
        /**
         * When an upgrade threw `cause`.
         */
        readonly status: "failed";
        readonly cause: unknown;
      }
    | { readonly status: "stopped"; readonly lacks: MissingFact }
  );
