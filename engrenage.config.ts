import { defineConfig } from "@auaust/engrenage/config";
import { schemas } from "@auaust/engrenage/roles";

export default defineConfig({
  preset: "library",
  visibility: "private",
  packageScripts: {
    exclude: ["ci:publish"],
  },
  environments: {
    src: {
      execution: { syntax: "2026-11" },
    },
  },
  src: {
    roles: [
      schemas(),
      {
        name: "declarers",
        purpose: "Functions creating option declarations.",
        accepts: "declare*.ts",
        exports: "named-match",
        effects: "confined",
      },
    ],
    structure: {
      purpose: "The published library, within the Compass.",
      layers: ["versions", "parts"],
    },
  },
  tests: {
    structure: {
      purpose: "Behavior tests of the library, run against source and build.",
    },
    mirror: true,
  },
  github: {
    repositories: {
      nexus: {
        repository: "AUAUST/lib-js-nexus",
        visibility: "public",
      },
      engrenage: {
        repository: "AUAUST/lib-js-engrenage",
        visibility: "public",
      },
      metalbrain: {
        repository: "AUAUST/lib-js-metalbrain",
        visibility: "public",
      },
      extendo: {
        repository: "AUAUST/lib-js-extendo",
        visibility: "public",
      },
    },
  },
  agents: {
    preferred: ["claude"],
    attribution: false,
  },
});
