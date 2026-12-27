import type { OptionSource } from "#parts/options/types/OptionSource.ts";
import type { UpgradedValue } from "#parts/options/types/UpgradedValue.ts";

/**
 * A source whose value is brought to the current names and forms.
 */
export interface UpgradedSource extends OptionSource, UpgradedValue {}
