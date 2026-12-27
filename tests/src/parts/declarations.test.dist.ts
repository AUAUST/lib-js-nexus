import { cpSync, realpathSync } from "node:fs";

import {
  createProgram,
  flattenDiagnosticMessageText,
  getPreEmitDiagnostics,
  ModuleKind,
  ModuleResolutionKind,
  ScriptTarget,
} from "typescript";
import { expect, test } from "vitest";

import { createTemporaryProject } from "#tests/helpers/createTemporaryProject.ts";

function listDeclarationErrors(path: string): readonly string[] {
  const program = createProgram([path], {
    module: ModuleKind.NodeNext,
    moduleResolution: ModuleResolutionKind.NodeNext,
    target: ScriptTarget.ES2024,
    strict: true,
    declaration: true,
    emitDeclarationOnly: true,
    skipLibCheck: true,
    types: [],
  });

  return getPreEmitDiagnostics(program).map(({ messageText }) => {
    return flattenDiagnosticMessageText(messageText, "\n");
  });
}

test.each([
  ["extensions", "entry"],
  ["options", "schema"],
])(
  "a tool depending on nexus alone exports schemas typed by its %s entry",
  (entry, field) => {
    const { resolve } = createTemporaryProject({
      "package.json": JSON.stringify({ type: "module" }),
      "tool.ts": `
        import type { FormerForm } from "@auaust/nexus/${entry}";

        declare const former: FormerForm;

        export const copy = { ...former };

        export function readSchema() {
          if ("~standard" in former.${field}) {
            return former.${field};
          }

          throw new Error("Not a schema");
        }
      `,
    });

    const nexus = "node_modules/@auaust/nexus";

    cpSync("dist", resolve(`${nexus}/dist`), { recursive: true });
    cpSync("package.json", resolve(`${nexus}/package.json`));

    for (const dependency of ["@standard-schema/spec", "valibot"]) {
      cpSync(
        realpathSync(`node_modules/${dependency}`),
        resolve(`${nexus}/node_modules/${dependency}`),
        { recursive: true },
      );
    }

    expect(listDeclarationErrors(resolve("tool.ts"))).toEqual([]);
  },
);
