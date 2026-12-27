# @auaust/nexus

Options, config files and extensions for any tool, each kept working while the packages around it change version. Each entry is adoptable alone.

| Entry                              | Gives                                                            |
| ---------------------------------- | ---------------------------------------------------------------- |
| `@auaust/nexus/config`             | A tool's config file, found, loaded and refreshed                |
| `@auaust/nexus/options`            | A tool's options, declared once and read from every source       |
| `@auaust/nexus/extensions`         | What extensions and listed packages contribute to a tool         |
| `@auaust/nexus/extensions/schemas` | Valibot schemas of what a config states of extensions            |
| `@auaust/nexus/surfaces`           | The functions another package offers, or which package to update |

## Functions offered between packages

A package offers functions to others at a versioned entry, `<package>/<surface>/v<N>`. That version is the surface's own, apart from the package's.

### Calling

```ts
import { createSurfaceOpener } from "@auaust/nexus/surfaces";

const surfaces = createSurfaceOpener<{
  "@acme/tracker/issues/v1": typeof import("@acme/tracker/issues/v1");
}>({ root: process.cwd() });

const {
  functions,
  refusal,
} = await surfaces.open("@acme/tracker/issues/v1", ["readIssue", "listIssues"]);

if (refusal) {
  throw new Error(`my-tool cannot read issues. ${refusal.message}`);
}

await functions.readIssue(12);
```

The package is the one the project at `root` finds in its `node_modules` or those above. A refusal is returned, so the caller decides whether it stops:

| `refusal.kind` | Meaning                                                | Remedy                               |
| -------------- | ------------------------------------------------------ | ------------------------------------ |
| `absent`       | The package is not installed                           | Install it                           |
| `outdated`     | It offers only former versions of the surface, or none | Update it                            |
| `ahead`        | It offers a later version, and no longer this one      | Update the package opening the entry |
| `broken`       | It lists the entry, whose file is missing              | Reinstall it                         |
| `incomplete`   | The entry lacks a named function                       | Update the package offering it       |

A wrong version is refused before any code of the package runs, a missing function before any is called. An error the package's own code throws while loading is thrown as it is.

A caller:

- Names every function it takes, and calls no other.
- Declares the package as an optional peer dependency with an open range, such as `>=0.5.2`: package managers then warn of a release too old, and the opening refuses one too recent.
- Says in its own message who is calling, which nexus does not know.

### Offering

List each version in `exports`:

```json
{
  "exports": {
    "./issues/v1": "./dist/issues/v1.mjs",
    "./issues/v2": "./dist/issues/v2.mjs"
  }
}
```

Within a `v<N>`, a provider:

- Removes and narrows nothing: every call that worked keeps working. A change that cannot hold this is a new `v<N>`.
- Gives an addition callers rely on a new function name, never a new parameter alone: an older release would ignore the parameter without a word.
- Adds functions a caller supplies only as optional ones, and accepts those it does not know with a warning: refusing them would break a newer caller, ignoring them silently would hide typos.

A former version is ordinary code kept over the current one. Dropping its entry is a deliberate break, which its callers are told of as `ahead`.
