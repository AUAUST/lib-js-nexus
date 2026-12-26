import { isArray } from "@auaust/toolkit/array";
import { isPlainObject } from "@auaust/toolkit/object";
import { isString } from "@auaust/toolkit/string";

import { firstVersion, wrapperFields } from "#versions/contributions/constants";
import { parseVersion } from "#versions/contributions/utils/parseVersion.ts";
import type {
  Observation,
  OpenedContribution,
} from "#versions/contributions/types";

function refuse(
  written: unknown,
  kind: "format" | "malformed",
  reason: string,
): OpenedContribution {
  return {
    written: isString(written) ? written : "unknown",
    content: undefined,
    observations: [
      {
        kind,
        reason,
        update: kind === "format" ? "owner" : "contributor",
      },
    ],
  };
}

function isFieldList(value: unknown): value is readonly string[] {
  return isArray(value) && value.every((field) => isString(field));
}

/**
 * Reads the version and the entries a contribution states, a bare list being
 * the first version.
 */
export function openContribution(contribution: unknown): OpenedContribution {
  const wrapper = isArray(contribution)
    ? { entries: contribution }
    : contribution;

  if (!isPlainObject(wrapper)) {
    return refuse(
      undefined,
      "malformed",
      "it is neither a list nor an object holding `entries`",
    );
  }

  const {
    format: statedFormat = firstVersion,
    version: written = firstVersion,
    essential = [],
    entries,
  }: Record<string, unknown> = wrapper;

  const format = parseVersion(statedFormat);

  if (format === undefined) {
    return refuse(written, "malformed", "its `format` is no version");
  }

  if (format.breaking > 1) {
    return refuse(
      written,
      "format",
      `its format ${String(statedFormat)} is newer than the ${firstVersion} known`,
    );
  }

  const version = parseVersion(written);

  if (version === undefined) {
    return refuse(
      written,
      "malformed",
      'its `version` is no "<breaking>.<additive>" text',
    );
  }

  if (!isFieldList(essential)) {
    return refuse(written, "malformed", "its `essential` lists no field names");
  }

  if (!isArray(entries)) {
    return refuse(written, "malformed", "its `entries` is no list");
  }

  const unknownFields = Object.keys(wrapper).filter(
    (field) => !wrapperFields.some((known) => known === field),
  );

  return {
    written: String(written),
    content: {
      version,
      essential,
      entries,
    },
    observations: unknownFields.map((field): Observation => {
      return {
        kind: "unknown",
        subject: `wrapper: ${field}`,
        reason: `its own field \`${field}\`, beside \`entries\`, is unknown and ignored`,
        update: format.additive > 0 ? "owner" : "contributor",
      };
    }),
  };
}
