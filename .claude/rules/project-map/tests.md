---
paths:
  - tests/**
---

# Project map: tests

```
tests/  Behavior tests of the library, run against source and build.  (global roles: helpers constants.ts *.d.ts setup.ts tsconfig.json tsconfig.*.json)
├─ samples/  Tools of shapes nexus claims to serve, each written as an outside package would, on the parts it takes.
│  └─ badge{options page}  A Vite plugin showing a badge in the page, configured by its host, a config file and the page.
│     ├─ options  The badge's options, declared once for the server and the page.
│     └─ page  The part shipped to the browser: what the badge says there.
└─ src/  mirrors src
```
