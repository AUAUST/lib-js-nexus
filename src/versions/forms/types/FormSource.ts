import type { StandardSchemaV1 } from "@standard-schema/spec";

import type { Form } from "#versions/forms/types/Form.ts";

/**
 * What states a form: a synchronous Standard Schema leaving out the fields it
 * does not know and renaming none, or the form itself.
 */
export type FormSource<Value> = Form<Value> | StandardSchemaV1<unknown, Value>;
