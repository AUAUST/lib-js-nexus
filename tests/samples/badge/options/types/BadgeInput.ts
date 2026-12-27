import type { InputOf } from "@auaust/nexus/options";

import type { declareBadge } from "#tests/samples/badge/options/operations/declareBadge.ts";

/**
 * What the badge's options may be given, in any source.
 */
export type BadgeInput = InputOf<ReturnType<typeof declareBadge>>;
