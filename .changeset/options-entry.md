---
"@auaust/nexus": patch
---

- Add the `@auaust/nexus/options` entry, declaring a tool's options once and reading them from every named source, each mistake reported with its option and source
- Add a warning in `registry.findings` of `@auaust/nexus/extensions` for each field nexus does not know at any depth of a slot's declaration
