import type { ConfigForm } from "#parts/config/types/ConfigForm.ts";

interface Options<Missing> {
  /**
   * The tool's name, which its config files are named after.
   */
  readonly name: string;
  /**
   * The places the config file may take.
   *
   * @default both
   */
  readonly forms?: readonly ConfigForm[] | undefined;
  /**
   * The extensions accepted, each with its dot.
   *
   * @default `.js`, `.ts`, `.mjs`, `.cjs`, `.mts`, `.cts`, `.json`, `.jsonc`,
   * `.json5`, `.yaml`, `.yml` and `.toml`
   */
  readonly extensions?: readonly string[] | undefined;
  /**
   * Creates one climb's check of whether a directory without a config ends it;
   * unset, loads never climb.
   */
  createRootCheck?(
    start: string,
  ): (directory: string) => boolean | Promise<boolean>;
  /**
   * What stands for the config of a project without a config file.
   *
   * @default `undefined`
   */
  missing?(root: string): Missing;
}

/**
 * How one tool's config file is found, and what stands for a missing one, which
 * `missing` must state unless `undefined` may.
 */
export type ConfigLoaderOptions<Missing> = Options<Missing> &
  (undefined extends Missing ? unknown : { readonly missing: unknown });
