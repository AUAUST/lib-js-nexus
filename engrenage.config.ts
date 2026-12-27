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
      namespaces: {
        samples: {
          purpose: "Tools of shapes nexus claims to serve, each written as an outside package would, on the parts it takes.",
          domains: {
            badge: {
              purpose: "A Vite plugin showing a badge in the page, configured by its host, a config file and the page.",
              domains: {
                options: {
                  purpose: "The badge's options, declared once for the server and the page.",
                },
                page: {
                  purpose: "The part shipped to the browser: what the badge says there.",
                },
              },
            },
          },
        },
      },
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
