import type {
  ObjectReading,
  OptionReading,
  RecordReading,
} from "#parts/options/apis";
import type { Declaration } from "#parts/options/ports";
import type { DeclarationEntries } from "#parts/options/types/DeclarationEntries.ts";
import type { ObjectDeclaration } from "#parts/options/types/ObjectDeclaration.ts";
import type { RecordDeclaration } from "#parts/options/types/RecordDeclaration.ts";
import type { ReferenceDeclaration } from "#parts/options/types/ReferenceDeclaration.ts";

/**
 * The reading of the option `Source` declares, `Unset` being its input when no
 * source sets it; `never` when `Source` is no declaration.
 */
export type ReadingOf<
  Source,
  Unset = never,
> = Source extends ReferenceDeclaration<infer Target, unknown, unknown, never>
  ? ReadingOf<Target, Unset>
  : Source extends ObjectDeclaration<
        infer Entries extends DeclarationEntries,
        infer Input,
        infer Output,
        infer Context
      >
    ? ObjectReading<Entries, Input | Unset, Output, Context>
    : Source extends RecordDeclaration<
          infer Member,
          infer Input,
          infer Output,
          infer Context
        >
      ? RecordReading<Member, Input | Unset, Output, Context>
      : Source extends Declaration<infer Input, infer Output, infer Context>
        ? OptionReading<Input | Unset, Output, Context>
        : never;
