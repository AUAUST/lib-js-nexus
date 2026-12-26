import type { Finding } from "#parts/extensions/types";

/**
 * Extensions a tool cannot be given, its message listing every reason.
 */
export class ExtensionsError extends Error {
  public override readonly name = "ExtensionsError";

  /**
   * The refusals among them, of contributions no slot can read.
   */
  public readonly findings: readonly Finding[];

  constructor(message: string, findings: readonly Finding[]) {
    super(message);

    this.findings = findings;
  }
}
