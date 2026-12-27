import { rmSync } from "node:fs";
import { resolve } from "node:path";
import { runInNewContext } from "node:vm";

import { build, createServer, type Plugin, type Rolldown } from "vite";
import { describe, expect, onTestFinished, test, vi } from "vitest";

import { keys } from "@auaust/toolkit/object";

import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";
import { createBadgePlugin } from "#tests/samples/badge";
import type { BadgePage } from "#tests/samples/badge/page";

interface PageScript {
  render(page: BadgePage): string;
}

const width = 80;

function createHost(files: Record<string, string>) {
  return createTemporaryProject({
    "page.js": 'export { render } from "virtual:badge";',
    ...files,
  });
}

async function serve(root: string, plugin: Plugin) {
  const server = await createServer({
    root,
    base: "/docs/",
    configFile: false,
    logLevel: "silent",
    plugins: [plugin],
    server: {
      middlewareMode: true,
      ws: false,
    },
    optimizeDeps: {
      noDiscovery: true,
    },
  });

  onTestFinished(async () => server.close());

  return {
    async render(): Promise<string> {
      const { render } = (await server.ssrLoadModule("/page.js")) as PageScript;

      return render({ width, warn: vi.fn() });
    },
    tell(event: "add" | "change" | "unlink", file: string) {
      server.watcher.emit("all", event, file);
    },
  };
}

async function bundle(root: string, plugin: Plugin) {
  const [output] = (await build({
    root,
    configFile: false,
    logLevel: "silent",
    plugins: [plugin],
    build: {
      write: false,
      lib: {
        entry: "page.js",
        name: "badge",
        formats: ["iife"],
      },
    },
  })) as Rolldown.RolldownOutput[];

  if (output === undefined) {
    throw new Error("Vite built nothing");
  }

  return output.output;
}

/**
 * The packages holding modules of `script`, and each module no package or sample
 * holds, such as one of Node.
 */
function listOrigins(root: string, { modules }: Rolldown.OutputChunk) {
  const own = [resolve("tests/samples"), root, "\0virtual:badge"];

  const origins = keys(modules)
    .filter((id) => !own.some((start) => id.startsWith(start)))
    .map((id) => {
      return id.startsWith(resolve("dist"))
        ? "@auaust/nexus"
        : (/.*\/node_modules\/((?:@[^/]+\/)?[^/]+)/u.exec(id)?.[1] ?? id);
    });

  return new Set(origins);
}

describe("a tool configured by its host program", () => {
  test("reads its host's options, a config file and its host's defaults together", async () => {
    const { root } = createHost({
      "badge.config.ts": `export default {
        corner: "right",
        label: (width: number) => \`\${width}px\`,
        tags: { append: "file" },
      };`,
    });

    const { render } = await serve(
      root,
      createBadgePlugin({
        corner: "left",
        tags: { append: "host" },
      }),
    );

    expect(await render()).toBe("left: 80px at /docs/ [dev, file, host]");
  });

  test("names the source at fault", async () => {
    const { root } = createHost({
      "badge.config.ts": "export default { label: 3 };",
    });

    const {
      render,
    } = await serve(root, createBadgePlugin({ corner: "top" as "left" }));

    await expect(render()).rejects.toThrow(
      /the options of the badge plugin: corner .*badge\.config\.ts: label /su,
    );
  });

  test("sees its config file come, change and go in one process", async () => {
    const project = createHost({});
    const file = project.resolve("badge.config.js");

    const { render, tell } = await serve(
      project.root,
      createBadgePlugin({ label: (size) => `host ${size}` }),
    );

    expect(await render()).toBe("right: host 80 at /docs/ [dev]");

    project.write("badge.config.js", 'export default { corner: "left" };');
    tell("add", file);

    expect(await render()).toBe("left: host 80 at /docs/ [dev]");

    project.write("badge.config.js", 'export default { tags: "edited" };');
    tell("change", file);

    expect(await render()).toBe("right: host 80 at /docs/ [edited]");

    rmSync(file);
    tell("unlink", file);

    expect(await render()).toBe("right: host 80 at /docs/ [dev]");
  });

  test("ships one script holding the options entry alone, run without Node", async () => {
    const { root } = createHost({
      "badge.config.js": 'export default { tags: ["file"] };',
    });

    const [script, ...others] = await bundle(
      root,
      createBadgePlugin({ label: (size) => `host ${size}` }),
    );

    expect(others).toEqual([]);
    expect(script.imports).toEqual([]);

    expect(listOrigins(root, script)).toEqual(
      new Set(["@auaust/nexus", "@auaust/toolkit", "leven", "valibot"]),
    );

    const { badge } = runInNewContext(`${script.code}; ({ badge })`) as {
      badge: PageScript;
    };

    const warn = vi.fn();

    expect(
      badge.render({
        width,
        stated: { corner: "left" },
        warn,
      }),
    ).toBe("left: host 80 at / [file]");
  });
});
