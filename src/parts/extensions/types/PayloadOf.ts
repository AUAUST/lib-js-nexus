import type { HookEntry } from "#parts/extensions/types/HookEntry.ts";

export type PayloadOf<Entry> = Entry extends HookEntry<infer Payload>
  ? Payload
  : never;
