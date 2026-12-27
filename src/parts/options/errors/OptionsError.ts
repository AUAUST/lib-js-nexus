import type { Finding } from "#parts/options/types";

/**
 * Options holding mistakes, its message listing each.
 */
export class OptionsError extends Error {
  public override readonly name = "OptionsError";

  public readonly findings: readonly Finding[];

  constructor(
    subject: string,
    findings: readonly Finding[],
    options?: ErrorOptions,
  ) {
    super(
      `Invalid ${subject}:\n${findings
        .map(({ message }) => `- ${message}`)
        .join("\n")}`,
      options,
    );

    this.findings = findings;
  }
}
