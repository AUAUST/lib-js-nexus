import { isArray } from "@auaust/toolkit";

import type { Finding } from "#parts/options/types";

/**
 * Options holding mistakes, its message listing each; an instance from another
 * installed copy of nexus is one of this class too.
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

  public static [Symbol.hasInstance](value: unknown): value is OptionsError {
    return (
      super[Symbol.hasInstance](value) ||
      (this === OptionsError &&
        value instanceof Error &&
        value.name === "OptionsError" &&
        "findings" in value &&
        isArray(value.findings))
    );
  }
}
