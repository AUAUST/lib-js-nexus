import { defineMetalbrainConfig } from "@auaust/engrenage/metalbrain";

export default defineMetalbrainConfig.at(import.meta.url)({
  compass: "Nexus makes a tool configurable and extensible, and keeps it so while everything around it changes. The tool's author declares which options it takes, what others can add to it, and, when either changes, how what was written before carries over. Nexus finds what users wrote and what packages provide, checks it, brings it up to date, and hands the tool values it can trust, or tells the user exactly what to fix. Packages released at different times keep working together, or say precisely why they cannot. An author can adopt any part of this alone.",
  github: {
    labels: {
      Compatibility: "Versions of a contract, upgrades from its former forms, refusals and warnings, and the samples checking them.",
      Configuration: "Finding, loading, refreshing and watching a tool's config file, and the definers typing it.",
      Delivery: "CI workflows, changesets, versions, changelogs and publishing.",
      Dependencies: "Dependencies and their upgrades, `@auaust/engrenage` included.",
      Documentation: "Public documentation: README, JSDoc and contract docs.",
      Extensions: "What others add to a tool: extensions, slots, contributions, their registry and collection from packages.",
      Linting: "Lint rules and conventions, other than structure boundaries.",
      Metalbrain: "Instruction content and agent records: AGENTS.md sections, rule files, skills, backlog and logs.",
      Options: "Declaring options: their schemas, defaults, documentation, and the types derived from them.",
      Packaging: "Build outputs, entries and exports, their independence, the emitted manifest and bundling.",
      Sources: "Where option values come from: named sources, their precedence, merging and the origin of each value.",
      Structure: "Namespaces, domains, roles, aliases, barrels, project maps and import boundaries.",
      Tests: "The package's own test suites, their layout, helpers and fixtures.",
      Typing: "Type-level contracts and compiler settings: inference, precision, overloads and tsconfig.",
    },
  },
});
