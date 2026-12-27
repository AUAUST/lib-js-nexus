/**
 * Why an entry cannot be opened, each kind having one remedy: install the package,
 * update it, update what opens the entry, reinstall it, update it.
 */
export type RefusalKind =
  | "absent"
  | "outdated"
  | "ahead"
  | "broken"
  | "incomplete";
