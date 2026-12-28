# @auaust/nexus

## 0.0.3

### Patch Changes

- Add the `leavesOutRefused` option to `collectExtensions`, telling for each refused contribution or entry whether to go on without it, the registry's `findings` then stating it with the package to update (f27cf98bc)

## 0.0.2

### Patch Changes

- Add the `@auaust/nexus/surfaces` entry, opening the versioned entry an installed package offers with the functions named, or telling why it cannot and which package to update (f30afae59)

## 0.0.1

### Patch Changes

- Add the `@auaust/nexus/config` entry, finding a tool's config file at a project's root or in its `.config/`, loading it, and refreshing it on demand (cdd506d21)
- Add the `@auaust/nexus/extensions` entry, collecting what extensions and listed packages contribute to a tool's slots, and what a project takes of each (48e0a27b5)
- Add the `@auaust/nexus/extensions/schemas` entry, valibot schemas of package names and library choices; it needs `valibot` installed (48e0a27b5)
- Add versioned slots to `@auaust/nexus/extensions`: a contribution written for a former version is upgraded or refused with the package to update, and `checkSamples` tests a slot against what packages wrote (48e0a27b5)
- Add `registry.findings` to `@auaust/nexus/extensions`, listing what to act on, each field nexus does not know in a slot's declaration or its form does not know in a contribution included (48e0a27b5)
- Add `essential` to the contributions of `@auaust/nexus/extensions`: a contribution is refused when one of the fields it names is unknown or lost (48e0a27b5)
- Add `formerNames` to the entries, slots and extensions of `@auaust/nexus/extensions`: a reference to a former name reaches the current thing, with a notice in `registry.findings`, and a disputed name fails the load (48e0a27b5)
- Add `package` to the slot declarations of `@auaust/nexus/extensions`: findings on a slot whose contract another package owns name that package, and tell to update it where it is at fault (48e0a27b5)
- Add `registry.resolve` to `@auaust/nexus/extensions`, checking a name a tool holds, and suggest the likely name in errors on an unknown one (48e0a27b5)
- Add the `@auaust/nexus/options` entry, declaring a tool's options once and reading them from every named source, each mistake reported with its option and source; it needs `valibot` installed (cf1c10a9a)
- Add `former` and `formerNames` to the options of `@auaust/nexus/options`: a value written for a former version, or under a former key, is read in its current shape from any source, or refused with what it lacks, and `checkSamples` tests an option against what users wrote (cf1c10a9a)
- Add `entry` to the reading of an object or record of `@auaust/nexus/options`, giving the reading of one entry or member, which resolves apart from the whole with a context of its own (cf1c10a9a)
- Add recognition of an `OptionsError` another installed copy of `@auaust/nexus/options` throws: `instanceof` holds for it, and its findings are kept as they are (cf1c10a9a)
- Add `describeDefault` and `renderOptionPath` to `@auaust/nexus/options`, wording a default and an option's path as its own messages do (cf1c10a9a)
