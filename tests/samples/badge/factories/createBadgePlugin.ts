import { basename } from "node:path";
import { fileURLToPath } from "node:url";

import type { Plugin } from "vite";

import { createConfigLoader } from "@auaust/nexus/config";
import { readOptions, type OptionSource } from "@auaust/nexus/options";

import { pageModule } from "#tests/samples/badge/constants";
import { renderValue } from "#tests/samples/badge/operations/renderValue.ts";
import {
  declareBadge,
  owner,
  type BadgeInput,
} from "#tests/samples/badge/options";

const resolvedModule = `\0${pageModule}`;

const pageEntry = fileURLToPath(new URL("../page/index.ts", import.meta.url));

/**
 * Creates the plugin giving the page its badge, `input` winning over the config
 * file, and both over what Vite resolves.
 */
export function createBadgePlugin(input: Partial<BadgeInput> = {}): Plugin {
  const loader = createConfigLoader({ name: "badge" });

  let root = "";
  let base = "";

  async function listSources(): Promise<readonly OptionSource[]> {
    const config = await loader.load(root);

    return [
      {
        name: "the options of the badge plugin",
        kind: "statement",
        value: input,
      },
      {
        name: basename(config.file ?? "badge.config.js"),
        kind: "statement",
        value: config.input,
      },
      {
        name: "Vite's config",
        kind: "default",
        value: { base },
      },
    ];
  }

  return {
    name: "badge",
    configResolved(host) {
      ({ root, base } = host);
    },
    configureServer({ watcher, moduleGraph }) {
      watcher.on("all", (_event, file) => {
        if (!basename(file).startsWith("badge.")) {
          return;
        }

        loader.refresh(root);

        const page = moduleGraph.getModuleById(resolvedModule);

        if (page !== undefined) {
          moduleGraph.invalidateModule(page);
        }
      });
    },
    resolveId(id) {
      return id === pageModule ? resolvedModule : undefined;
    },
    async load(id) {
      if (id !== resolvedModule) {
        return;
      }

      const sources = await listSources();

      readOptions(declareBadge(), {
        owner,
        sources,
        report: ({ message }) => {
          this.warn(message);
        },
      });

      return `
        import { renderBadge } from ${JSON.stringify(pageEntry)};

        const sources = ${renderValue(sources)};

        export function render(page) {
          return renderBadge(sources, page);
        }
      `;
    },
  };
}
