import type { Reading } from "#versions/forms/types/Reading.ts";

/**
 * One shape a contract gives, or gave, its values.
 */
export interface Form<Value> {
  /**
   * Names each field it does not know, leaving it out; a known one it cannot
   * read is an issue.
   */
  read(value: unknown): Reading<Value>;
}
