export const firstVersion = "1.0";

export const wrapperFields = [
  "format",
  "version",
  "essential",
  "entries",
] as const;

export const findingSeverities = {
  format: "refusal",
  malformed: "refusal",
  newer: "refusal",
  dropped: "refusal",
  essential: "refusal",
  unreadable: "refusal",
  stopped: "refusal",
  misupgraded: "refusal",
  unknown: "warning",
  lost: "warning",
  upgraded: "notice",
} as const;
