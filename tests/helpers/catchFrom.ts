/**
 * The error stopping `run`, `undefined` when it returns.
 */
export function catchFrom(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
}
