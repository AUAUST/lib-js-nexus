---
"@auaust/nexus": patch
---

- Add the `@auaust/nexus/options` entry, declaring a tool's options once and reading them from every named source, each mistake reported with its option and source
- Add a warning in `registry.findings` of `@auaust/nexus/extensions` for each field nexus does not know at any depth of a slot's declaration
- Add `former` and `formerNames` to the options of `@auaust/nexus/options`: a value written for a former version, or under a former key, is read in its current shape from any source, or refused with what it lacks, and `checkSamples` tests an option against what users wrote
