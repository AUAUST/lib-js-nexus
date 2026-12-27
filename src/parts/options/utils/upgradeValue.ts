import { isPlainObject } from "@auaust/toolkit";
import { includes } from "@auaust/toolkit/array";
import { toMessage } from "@auaust/toolkit/error";
import { entries, getOwn, keys, record } from "@auaust/toolkit/object";

import { createFinding } from "#parts/options/utils/createFinding.ts";
import { getMerge } from "#parts/options/utils/getMerge.ts";
import { isUnderPath } from "#parts/options/utils/isUnderPath.ts";
import { readCurrentForm } from "#parts/options/utils/readCurrentForm.ts";
import { refuseRebuilt } from "#parts/options/utils/refuseRebuilt.ts";
import { restoreNames } from "#parts/options/utils/restoreNames.ts";
import {
  getPathKeys,
  readFrom,
  recognise,
  renderFieldPath,
  resolveFormerForm,
  type FormerForm,
  type Outcome,
  type Reading,
  type UnreadFields,
} from "#versions/forms";
import { suggestName } from "#versions/names";
import type { Declaration } from "#parts/options/ports";
import type {
  Finding,
  LayerMerge,
  OptionPath,
  UpgradedValue,
  UpgradeScope,
  ValueFinding,
} from "#parts/options/types";

function upgradeMembers(
  merge: LayerMerge,
  value: unknown,
  path: OptionPath,
  scope: UpgradeScope,
): UpgradedValue {
  if (
    !isPlainObject(value) ||
    (merge.kind !== "object" && merge.kind !== "record")
  ) {
    return {
      value,
      findings: [],
      refused: [],
    };
  }

  const named = merge.kind === "object"
    ? restoreNames(merge.entries, value, path, scope.source)
    : { value, findings: [] };

  const members = entries(named.value).map(([key, member]) => {
    const declaration = merge.kind === "object"
      ? getOwn(merge.entries, key)
      : merge.value;

    const upgraded = declaration === undefined
      ? {
          value: member,
          findings: [],
          refused: [],
        }
      : upgradeValue(declaration, member, [...path, key], scope);

    return [key, upgraded] as const;
  });

  return {
    value: record(members.map(([key, member]) => [key, member.value] as const)),
    findings: [
      ...named.findings,
      ...members.flatMap(([, { findings }]) => findings),
    ],
    refused: members.flatMap(([, { refused }]) => refused),
  };
}

/**
 * `form` reading a value as written or, where that reads more of it, with its
 * members brought to their current form, then given to `take`.
 */
function acceptUpgradedMembers(
  form: FormerForm<unknown>,
  bringMembers: (value: unknown) => UpgradedValue,
  take: (members: UpgradedValue) => void,
): FormerForm<unknown> {
  return {
    ...form,
    read(value) {
      const asWritten = form.read(value);

      if (asWritten.issues === undefined && !asWritten.unknown?.length) {
        return asWritten;
      }

      const members = bringMembers(value);
      const upgraded = form.read(members.value);

      const readsMore = (
        upgraded.issues === undefined &&
        (asWritten.issues !== undefined ||
          (upgraded.unknown ?? []).length < (asWritten.unknown ?? []).length)
      );

      if (!readsMore) {
        return asWritten;
      }

      take(members);

      return upgraded;
    },
  };
}

function describeFailure(
  outcome: Exclude<Outcome<unknown>, { readonly status: "read" }>,
  owner: string,
): readonly [ValueFinding["kind"], string] {
  switch (outcome.status) {
    case "stopped": {
      const { fact, statedIn } = outcome.lacks;

      return [
        "stopped",
        `is written in a former form, its upgrade lacking ${fact}, to state in \`${statedIn}\``,
      ];
    }

    case "failed": {
      return [
        "misupgraded",
        `is written in a former form, its upgrade by ${owner} failing: ${toMessage(outcome.cause)}`,
      ];
    }

    case "unreadable":
    case "misupgraded": {
      const issues = outcome.issues.map(({ message, path = [] }) => {
        const field = renderFieldPath(path);

        return field === "" ? message : `\`${field}\`: ${message}`;
      });

      return [
        "misupgraded",
        `is written in a former form, its upgrade by ${owner} giving what it cannot read: ${issues.join("; ")}`,
      ];
    }
  }
}

function reportUnread(
  { unknown, lost }: UnreadFields,
  merge: LayerMerge,
  path: OptionPath,
  { source, owner }: UpgradeScope,
): readonly ValueFinding[] {
  const known = merge.kind === "object" ? keys(merge.entries) : [];

  return [
    ...unknown.map((field) => {
      const option = [...path, ...getPathKeys(field)];
      const name = getPathKeys(field).at(-1);

      const hint = name === undefined || includes(known, name)
        ? ""
        : suggestName(name, known);

      return createFinding(
        "unknown",
        source,
        option,
        `is unknown and ignored${hint}`,
      );
    }),
    ...lost.map((field) => {
      return createFinding(
        "lost",
        source,
        [...path, ...getPathKeys(field)],
        `is lost, ${owner} not knowing what its own upgrade gives`,
      );
    }),
  ];
}

/**
 * Brings what a source gives the option at `path` to its current names and forms,
 * each value upgraded alone and one that cannot be left as written.
 */
export function upgradeValue(
  declaration: Declaration<unknown, unknown, never>,
  value: unknown,
  path: OptionPath,
  scope: UpgradeScope,
): UpgradedValue {
  const merge = getMerge(declaration);

  if (merge.kind === "reference") {
    return upgradeValue(merge.target(), value, path, scope);
  }

  const { former = [], schema } = declaration;
  const { source, owner, isSupplied } = scope;
  const written = upgradeMembers(merge, value, path, scope);

  if (former.length === 0 || value === undefined) {
    return written;
  }

  function bringMembers(carried: unknown): UpgradedValue {
    return carried === value
      ? written
      : upgradeMembers(merge, carried, path, scope);
  }

  function readCurrent({ value: read, refused }: UpgradedValue) {
    return readCurrentForm(schema, read, (at, isMissing) => {
      const option = [...path, ...at];

      return (
        (isMissing && isSupplied(option)) ||
        refused.some((left) => {
          return isUnderPath(option, left);
        })
      );
    });
  }

  /**
   * Counts as unknown the keys a loose object accepts without declaring them.
   */
  function readStrictly(carried: unknown): Reading<unknown> {
    const members = bringMembers(carried);
    const reading = readCurrent(members);

    if (merge.kind !== "object" || !isPlainObject(members.value)) {
      return reading;
    }

    const undeclared = keys(members.value)
      .filter((key) => getOwn(merge.entries, key) === undefined)
      .map((key) => [key]);

    const nested = (reading.unknown ?? []).filter(({ length }) => length > 1);

    return { ...reading, unknown: [...undeclared, ...nested] };
  }

  function resolveForms(take: (members: UpgradedValue) => void) {
    return former.map((form) => {
      return acceptUpgradedMembers(
        resolveFormerForm(form.schema, (carried, at) => {
          return form.upgrade(carried, at);
        }),
        bringMembers,
        take,
      );
    });
  }

  const current = readStrictly(value);

  const start = recognise(
    {
      current: { read: () => current },
      former: resolveForms(() => {}).map((form) => {
        return refuseRebuilt(form, current);
      }),
    },
    value,
  );

  if (start === former.length) {
    return written;
  }

  const taken: Finding[] = [];

  const outcome = readFrom<UpgradedValue>(
    {
      current: {
        read(carried) {
          const members = bringMembers(carried);
          const reading = readCurrent(members);

          return reading.issues === undefined
            ? {
                ...reading,
                value: { ...members, value: reading.value },
              }
            : reading;
        },
      },
      former: resolveForms((members) => {
        taken.push(
          ...members.findings.filter(({ kind }) => {
            return kind !== "stopped" && kind !== "misupgraded";
          }),
        );
      }),
    },
    start,
    value,
    path,
  );

  const unread = reportUnread(outcome, merge, path, scope);

  if (outcome.status !== "read") {
    const [kind, reason] = describeFailure(outcome, owner);

    return {
      value,
      findings: [
        createFinding(kind, source, path, reason),
        ...taken,
        ...unread,
      ],
      refused: [path],
    };
  }

  const { value: read, findings, refused } = outcome.value;

  return {
    value: read,
    findings: [
      createFinding(
        "upgraded",
        source,
        path,
        "is written in a former form, read through its upgrade",
      ),
      ...taken,
      ...unread,
      ...findings,
    ],
    refused,
  };
}
