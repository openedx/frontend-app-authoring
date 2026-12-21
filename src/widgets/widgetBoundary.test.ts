import { existsSync, readdirSync } from 'fs';
import path from 'path';
import ts from 'typescript';

/*
 * Every widget under `src/widgets` must be removable from this package, so another package that depends on it can host
 * the widget. No other check enforces that. `@src` resolves to any file in the package, so the type-check, the linter
 * and the build all pass when a widget reaches into Authoring's internals. This test checks these rules for each
 * widget (a directory with an `app.tsx`):
 *
 * - A relative import, static or dynamic, stays inside the widget's own directory.
 * - An `@src/...` import names something the package index exports: the same value or type, through any barrel or
 *   alias, not just the same name. A default import stands for the module's default export. So a widget imports no
 *   other widget.
 * - Nothing else in the package imports from `src/widgets`, but the lists of default apps (`src/slots.tsx`,
 *   `src/provides.ts`) and tests. Anything else would break Authoring when the widget is removed.
 *
 * The names are matched with the TypeScript compiler's type checker, over the program the package build compiles
 * (tests and their helpers are not in it).
 */

/** Directories of `src/widgets` that are not widgets yet. */
const pending = [
  'course-apps',
];

/**
 * Modules outside `src/widgets` that import from it, beyond the lists of default apps, with the reason each still
 * does. Relative to `src/`. Each is a reverse dependency: a widget that cannot be removed without breaking Authoring.
 */
const reverseDependencies: Record<string, string> = {
  'pages-and-resources/SettingsComponent.jsx': 'Loads the course apps\' settings pages, which are not widgets yet.',
};

/** What may import from `src/widgets`, beyond tests: the lists of default apps. Relative to `src/`. */
const defaultAppLists = ['slots.tsx', 'provides.ts'];

const srcDir = path.resolve(__dirname, '..');
const rootDir = path.resolve(srcDir, '..');
const widgetsDir = __dirname;
const indexFile = path.join(srcDir, 'index.ts');

const inside = (dir: string, file: string) => file.startsWith(`${dir}${path.sep}`);
const relative = (file: string) => path.relative(srcDir, file);

// The program the package build compiles. Its files are exactly the package's code.
const buildConfig = ts.getParsedCommandLineOfConfigFile(path.join(rootDir, 'tsconfig.build.json'), {}, {
  ...ts.sys,
  onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
    throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
  },
})!;
const packageFiles = buildConfig.fileNames.filter((file) => !file.endsWith('.d.ts')).map((file) => path.resolve(file));
const program = ts.createProgram({ rootNames: packageFiles, options: { ...buildConfig.options, noEmit: true } });
const checker = program.getTypeChecker();

/** The declaration a symbol stands for, past imports, re-exports and aliases. */
const original = (symbol: ts.Symbol): ts.Symbol => {
  let current = symbol;
  // A fixed number of steps, in case of a cycle.
  for (let step = 0; step < 20; step++) {
    if (current.flags & ts.SymbolFlags.Alias) {
      current = checker.getAliasedSymbol(current);
    }
    // Follows `export const { name } = namespace;`, with `import * as namespace from '...'`, to the module's `name`.
    const declaration = current.declarations?.[0];
    const variable = declaration && ts.isBindingElement(declaration) && ts.isObjectBindingPattern(declaration.parent)
      ? declaration.parent.parent
      : undefined;
    const namespace = variable && ts.isVariableDeclaration(variable) && variable.initializer
        && ts.isIdentifier(variable.initializer) && ts.isVariableDeclarationList(variable.parent)
        && (variable.parent.flags & ts.NodeFlags.Const)
      ? checker.getSymbolAtLocation(variable.initializer)
      : undefined;
    if (!namespace || !namespace.declarations?.some(ts.isNamespaceImport)) {
      return current;
    }
    const element = declaration as ts.BindingElement;
    const name = (element.propertyName ?? element.name).getText();
    const member = checker.tryGetMemberInModuleExports(name, checker.getAliasedSymbol(namespace));
    if (!member) {
      return current;
    }
    current = member;
  }
  return current;
};

/** The declarations behind the names the package index exports. */
const indexSource = program.getSourceFile(indexFile);
const indexModule = indexSource && checker.getSymbolAtLocation(indexSource);
const indexExports = new Set(indexModule ? checker.getExportsOfModule(indexModule).map(original) : []);

interface Reference {
  specifier: string;
  line: number;
  /** The import or export statement, if the reference is one. The names it takes are read from it. */
  declaration?: ts.ImportDeclaration | ts.ExportDeclaration;
}

/** Every module a file refers to: imports, re-exports, dynamic imports and `require()` calls. */
const referencesOf = (source: ts.SourceFile): Reference[] => {
  const found: Reference[] = [];
  const line = (node: ts.Node) => source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1;
  const visit = (node: ts.Node) => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) && node.moduleSpecifier
      && ts.isStringLiteral(node.moduleSpecifier)
    ) {
      found.push({ specifier: node.moduleSpecifier.text, line: line(node), declaration: node });
    } else if (
      ts.isCallExpression(node) && node.arguments.length > 0 && ts.isStringLiteralLike(node.arguments[0])
      && (node.expression.kind === ts.SyntaxKind.ImportKeyword
        || (ts.isIdentifier(node.expression) && node.expression.text === 'require'))
    ) {
      found.push({ specifier: node.arguments[0].text, line: line(node) });
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
};

/** The file or directory a relative or `@src/` specifier names, without resolving extensions. */
const target = (from: string, specifier: string): string | undefined => {
  if (specifier.startsWith('@src/')) {
    return path.join(srcDir, specifier.slice('@src/'.length));
  }
  if (specifier === '.' || specifier.startsWith('./') || specifier.startsWith('../')) {
    return path.resolve(path.dirname(from), specifier);
  }
  return undefined;
};

/** The names an import or re-export statement takes from its module, or the reason it names none. */
const namesOf = (declaration: ts.ImportDeclaration | ts.ExportDeclaration): [string, ts.Node][] | string => {
  if (ts.isExportDeclaration(declaration)) {
    return declaration.exportClause && ts.isNamedExports(declaration.exportClause)
      ? declaration.exportClause.elements.map((element) => [(element.propertyName ?? element.name).text, element.name])
      : 'is re-exported whole: re-export the names';
  }
  const clause = declaration.importClause;
  if (!clause) {
    return 'is imported for its side effects: import an exported name';
  }
  const bindings = clause.namedBindings;
  if (bindings && ts.isNamespaceImport(bindings)) {
    return 'is imported as a namespace: import the names';
  }
  return [
    ...(clause.name ? [['default', clause.name] as [string, ts.Node]] : []),
    ...(bindings?.elements ?? []).map((element): [string, ts.Node] => [
      (element.propertyName ?? element.name).text,
      element.name,
    ]),
  ];
};

/** Each place a widget breaks the rules, as `<file>:<line>: <problem>`. */
const importProblems = (widgetDir: string): string[] => {
  const problems: string[] = [];
  packageFiles.filter((file) => inside(widgetDir, file)).sort().forEach((file) => {
    const source = program.getSourceFile(file);
    referencesOf(source!).forEach(({ specifier, line, declaration }) => {
      const report = (problem: string) => problems.push(`${relative(file)}:${line}: ${problem}`);
      const named = target(file, specifier);
      if (!named) {
        // An import from another package.
        return;
      }
      if (!specifier.startsWith('@src/')) {
        if (!inside(widgetDir, named)) {
          report(`${specifier} is outside the widget`);
        }
        return;
      }
      if (inside(widgetDir, named) || named === widgetDir) {
        report(`${specifier} is the widget's own: import it by a relative path`);
        return;
      }
      if (named === widgetsDir || inside(widgetsDir, named)) {
        report(`${specifier} is in src/widgets: a widget imports no other widget`);
        return;
      }
      if (!declaration) {
        report(`${specifier} is a dynamic import through @src: import an exported name`);
        return;
      }
      const names = namesOf(declaration);
      if (typeof names === 'string') {
        report(`${specifier} ${names}`);
        return;
      }
      names.forEach(([name, node]) => {
        const symbol = checker.getSymbolAtLocation(node);
        if (!symbol || !indexExports.has(original(symbol))) {
          report(`${name} from ${specifier} is not exported by the package index`);
        }
      });
    });
  });
  return problems;
};

/** Package modules outside `src/widgets` that import from it, besides the lists of default apps. Relative to `src/`. */
const reverseImporters = (): string[] =>
  packageFiles
    .filter((file) => !inside(widgetsDir, file) && !defaultAppLists.includes(relative(file)))
    .filter((file) =>
      referencesOf(program.getSourceFile(file)!).some(({ specifier }) => {
        const named = target(file, specifier);
        return named !== undefined && (named === widgetsDir || inside(widgetsDir, named));
      })
    )
    .map(relative)
    .sort();

const directories = readdirSync(widgetsDir, { withFileTypes: true })
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
const widgets = directories.filter((name) => existsSync(path.join(widgetsDir, name, 'app.tsx')));

describe('the widgets', () => {
  it('are every directory of src/widgets, but the pending ones', () => {
    expect(widgets).toEqual(expect.arrayContaining(['CourseBar', 'LibraryBar', 'StudioFooter', 'StudioHeader']));
    expect(directories.filter((name) => !widgets.includes(name))).toEqual(pending);
  });

  it('are checked against a package index that exports something', () => {
    expect(indexExports.size).toBeGreaterThan(0);
  });

  it.each(widgets)('%s imports nothing of Authoring but what the package index exports', (name) => {
    expect(importProblems(path.join(widgetsDir, name))).toEqual([]);
  });

  it('are imported by nothing else in the package, but the lists of default apps and the listed modules', () => {
    expect(reverseImporters()).toEqual(Object.keys(reverseDependencies).sort());
  });
});
