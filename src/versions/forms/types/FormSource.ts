import type { StandardSchemaV1 } from "@standard-schema/spec";

import type { Form } from "#versions/forms/types/Form.ts";

/**
 * States a form: a synchronous Standard Schema leaving out fields it does not
 * know and renaming none, or the form itself.
 *
 * No finding names what a schema replaces or converts, as a fallback does, nor
 * an item missing from a list it lengthens, unless an object there lacks a field
 * of it. A {@link Form} of your own can, as `unknown`.
 */
export type FormSource<Value> = Form<Value> | StandardSchemaV1<unknown, Value>;
