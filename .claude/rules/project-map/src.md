---
paths:
  - src/**
---

# Project map: src

```
src/  versions < parts  The published library, within the Compass.  (global roles: constants.ts *.d.ts *.config.ts .config/*.ts tsconfig.json tsconfig.*.json)
├─ parts/  #parts/…  [isolated]  What a tool's author adopts, each part alone.
│  ├─ config*  Find, import and refresh the config file of a tool named by its caller.
│  ├─ extensions*{choices names schemas*}  Collect the extensions of a tool, check their ownership, and order what they and listed packages contribute to its slots.
│  │  ├─ choices  Read what a project takes of each extension and part its contributions by it.
│  │  ├─ names  Tell what a reference to an entry names, by its current name or a former one, with its scope or without.
│  │  └─ schemas*  Valibot schemas of what a config states of extensions, for a tool using valibot.
│  ├─ options*  Declare the options of a tool, and read them from every source stating them or supplying their defaults, whichever version each was written for.
│  └─ surfaces*  Open the versioned entry a package installed in a project offers, or state which package to update.
└─ versions/  #versions/…  forms < contributions < names  Read what was written for one version of a contract from another, or state why it cannot be: the part every entry shares, never one of its own.
   ├─ contributions  Read what a package contributes to a versioned place, reporting each refusal and loss with the package to update, and check the owner's samples.
   ├─ forms  Bring a value written in a former form to the current one through its owner's upgrades, whether its form is known or recognised.
   └─ names  Tell the current name of what a former one meant, which names are disputed, and what an unknown one likely meant.
```
