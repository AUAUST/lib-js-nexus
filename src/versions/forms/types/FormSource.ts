import type { StandardSchemaV1 } from "@standard-schema/spec";

import type { Form } from "#versions/forms/types/Form.ts";

/**
 * States a form: a synchronous Standard Schema leaving out fields it does not
 * know and renaming none, or the form itself.
 *
 * Findings can miss what a schema replaces or converts, as a fallback does,
 * and an item missing from a list it lengthens; a {@link Form} of your own can
 * name them, as `unknown`.
 */
export type FormSource<Value> = Form<Value> | StandardSchemaV1<unknown, Value>;
