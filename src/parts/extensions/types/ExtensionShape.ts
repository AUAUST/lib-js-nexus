import type { Renamable } from "#parts/extensions/types/Renamable.ts";
import type { SlotDeclaration } from "#parts/extensions/types/SlotDeclaration.ts";
import type { Contribution, Package } from "#versions/contributions";

/**
 * An extension of a tool stating its slots, by the entries each takes, what else
 * its extensions own, and what activates them.
 */
export interface ExtensionShape<
  Slots extends object = object,
  Owned extends object = object,
  Activation = unknown,
> extends Renamable {
  readonly name: string;
  /**
   * The package holding it, named in findings; an owner opening a slot to packages
   * states it, or that slot's own.
   */
  readonly package?: Required<Package>;
  readonly title?: string;
  readonly requires?: readonly string[];
  readonly when?: Activation;
  /**
   * What a listed package states of itself, among the `flags` its slots read.
   */
  readonly flags?: readonly string[];
  /**
   * Keys a listed package states that no slot or flag reads, each with its export.
   */
  readonly unread?: readonly string[];
  readonly owns?: Owned & {
    readonly slots?: {
      readonly [Slot in keyof Slots]?: SlotDeclaration<Slots[Slot]>;
    };
  };
  readonly contributes?: {
    readonly [Slot in keyof Slots]?: Contribution<Slots[Slot]>;
  };
}
