import type { ConfigForm } from "#parts/config/types/ConfigForm.ts";

/**
 * The files a tool's config is looked up in.
 */
export interface ConfigLookup {
  readonly name: string;
  readonly forms: readonly ConfigForm[];
  readonly extensions: readonly string[];
}
