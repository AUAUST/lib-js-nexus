---
"@auaust/nexus": patch
---

- Add the `@auaust/nexus/extensions` entry, collecting what extensions and listed packages contribute to a tool's slots
- Add the `@auaust/nexus/extensions/schemas` entry, valibot schemas of package names and library choices
- Add versioned slots to `@auaust/nexus/extensions`: a contribution written for a former version is upgraded or refused with the package to update, `registry.findings` lists what to act on, and `checkSamples` tests a slot against what packages wrote
- Add `formerNames` to the entries, slots and extensions of `@auaust/nexus/extensions`: a reference to a former name reaches the current thing, with a notice in `registry.findings`, and a disputed name fails the load
- Add `package` to the slot declarations of `@auaust/nexus/extensions`: findings on a slot whose contract another package owns name that package, and tell to update it where it is at fault
- Add `registry.resolve` to `@auaust/nexus/extensions`, checking a name a tool holds, and suggest the likely name in errors on an unknown one
