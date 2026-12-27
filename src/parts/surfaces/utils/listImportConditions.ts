/**
 * The conditions under which Node's `import()` reads `exports`, `module-sync`
 * only where Node can also `require` such a module.
 */
export function listImportConditions({
  require_module: requiresModules,
}: {
  readonly require_module?: boolean;
}): ReadonlySet<string> {
  return new Set([
    "node",
    "import",
    "node-addons",
    ...(requiresModules === true ? ["module-sync"] : []),
  ]);
}
