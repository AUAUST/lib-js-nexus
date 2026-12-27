/**
 * What the badge meets in the page showing it.
 */
export interface BadgePage {
  readonly width: number;
  /**
   * The options the page states itself, over every other source.
   */
  readonly stated?: unknown;
  warn(message: string): void;
}
