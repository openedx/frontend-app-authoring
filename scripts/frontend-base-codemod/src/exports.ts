/**
 * Lists the names a module entry point exports, using the TypeScript compiler, so `export *` chains and type-only
 * exports are followed the way a consumer's type-checker would follow them.
 */
import fs from 'node:fs';
import path from 'node:path';
import ts from 'typescript';

/** Finds frontend-base's root entry: the installed package first, then a source checkout given by path. */
export function findFrontendBaseEntry(repoRoot: string, override?: string): string | null {
  const candidates: string[] = [];
  if (override) {
    candidates.push(
      path.resolve(override, 'dist/index.d.ts'),
      path.resolve(override, 'index.ts'),
      path.resolve(override),
    );
  }
  candidates.push(path.join(repoRoot, 'node_modules/@openedx/frontend-base/dist/index.d.ts'));
  for (const candidate of candidates) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
      return candidate;
    }
  }
  return null;
}

export interface ExportInfo {
  /** Usable as a value (a function, constant, class or component), not only as a type. */
  isValue: boolean;
}

/** Returns every name exported by the module at `entry`, values and types alike. */
export function listExports(entry: string): Map<string, ExportInfo> {
  const program = ts.createProgram([entry], {
    allowJs: true,
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    noEmit: true,
    skipLibCheck: true,
    target: ts.ScriptTarget.ES2022,
  });
  const checker = program.getTypeChecker();
  const source = program.getSourceFile(entry);
  if (!source) {
    throw new Error(`Cannot read ${entry}`);
  }
  const moduleSymbol = checker.getSymbolAtLocation(source);
  if (!moduleSymbol) {
    throw new Error(`${entry} is not a module`);
  }
  const exports = new Map<string, ExportInfo>();
  for (const symbol of checker.getExportsOfModule(moduleSymbol)) {
    // `export type { X }` re-exports are aliases marked type-only; follow other aliases to what they name.
    const typeOnly = symbol.declarations?.some((declaration) => ts.isTypeOnlyImportOrExportDeclaration(declaration));
    const target = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
    exports.set(symbol.getName(), { isValue: !typeOnly && (target.flags & ts.SymbolFlags.Value) !== 0 });
  }
  return exports;
}
