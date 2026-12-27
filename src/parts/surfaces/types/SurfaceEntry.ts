/**
 * The keys of `Entries` naming a versioned entry, as `<package>/<surface>/v<N>`.
 */
export type SurfaceEntry<Entries> = keyof Entries &
  `${string}/${string}/v${number}`;
