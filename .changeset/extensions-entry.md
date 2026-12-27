---
"@auaust/nexus": patch
---

- Add the `@auaust/nexus/extensions` entry, collecting what extensions and listed packages contribute to a tool's slots, and what a project takes of each
- Add the `@auaust/nexus/extensions/schemas` entry, valibot schemas of package names and library choices; it needs `valibot` installed
- Add versioned slots to `@auaust/nexus/extensions`: a contribution written for a former version is upgraded or refused with the package to update, and `checkSamples` tests a slot against what packages wrote
- Add `registry.findings` to `@auaust/nexus/extensions`, listing what to act on, each field nexus does not know in a slot's declaration or its form does not know in a contribution included
- Add `essential` to the contributions of `@auaust/nexus/extensions`: a contribution is refused when one of the fields it names is unknown or lost
- Add `formerNames` to the entries, slots and extensions of `@auaust/nexus/extensions`: a reference to a former name reaches the current thing, with a notice in `registry.findings`, and a disputed name fails the load
- Add `package` to the slot declarations of `@auaust/nexus/extensions`: findings on a slot whose contract another package owns name that package, and tell to update it where it is at fault
- Add `registry.resolve` to `@auaust/nexus/extensions`, checking a name a tool holds, and suggest the likely name in errors on an unknown one
