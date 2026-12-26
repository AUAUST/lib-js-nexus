---
"@auaust/nexus": patch
---

- Add the `@auaust/nexus/extensions` entry, collecting what extensions and listed packages contribute to a tool's slots
- Add the `@auaust/nexus/extensions/schemas` entry, valibot schemas of package names and library choices
- Add versioned slots to `@auaust/nexus/extensions`: a contribution written for a former version is upgraded or refused with the package to update, `registry.findings` lists what to act on, and `checkSamples` tests a slot against what packages wrote
