import type { StandardSchemaV1 } from "@standard-schema/spec";

import type { Form } from "#versions/forms/types/Form.ts";

/**
 * A form, or synchronous Standard Schema omitting unknown fields, renaming none.
 * Findings can miss what it replaces, converts, or drops from lists it lengthens;
 * a {@link Form} names them as `unknown`.
 */
export type FormSource<Value> = Form<Value> | StandardSchemaV1<unknown, Value>;
