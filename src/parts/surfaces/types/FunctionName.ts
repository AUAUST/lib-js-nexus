/**
 * The names of the functions `Module` exports.
 */
export type FunctionName<Module> = {
  [Name in keyof Module]: Module[Name] extends (...inputs: never) => unknown
    ? Name
    : never;
}[keyof Module];
