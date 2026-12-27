import type { FieldPath } from "#versions/forms/types/FieldPath.ts";

/**
 * Why a form cannot read a value, in the shape Standard Schema gives it.
 */
export interface Issue {
  readonly message: string;
  readonly path?: FieldPath | undefined;
  /**
   * Whether it refuses the fields of the value at `path` together, knowing each.
   *
   * @default false
   */
  readonly isWhole?: boolean | undefined;
}
