import type { SlotDeclaration } from "#parts/extensions/types/SlotDeclaration.ts";

/**
 * An extension of a tool stating its slots, by the entries each takes, what else
 * its extensions own, and what activates them.
 */
export interface ExtensionShape<
  Slots extends object = object,
  Owned extends object = object,
  Activation = unknown,
> {
  readonly name: string;
  readonly title?: string;
  readonly requires?: readonly string[];
  readonly when?: Activation;
  /**
   * What a listed package states of itself, among the `flags` its slots read.
   */
  readonly flags?: readonly string[];
  readonly owns?: Owned & {
    readonly slots?: {
      readonly [Slot in keyof Slots]?: SlotDeclaration<Slots[Slot]>;
    };
  };
  readonly contributes?: {
    readonly [Slot in keyof Slots]?: readonly Slots[Slot][];
  };
}
