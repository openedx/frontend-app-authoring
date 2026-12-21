import { existsSync, readdirSync, readFileSync } from 'fs';
import path from 'path';
import ts from 'typescript';

import * as pkg from './index';

/*
 * A README under src/ shows imports from the package. They name `./src` in a diff against this package's
 * `site.config.dev.tsx`, `@openedx/frontend-app-authoring` elsewhere, or the widgets subpath,
 * `@openedx/frontend-app-authoring/widgets`. The package has no other subpath.
 *
 * Each value a README imports must be exported by the package index, or by the widgets index (`widgets/index.ts`).
 * Each type must be listed in `tests/readmeTypes.ts`, which the type-check compiles. It goes in the import from the
 * same module: `../index` for the package, `../widgets` for the widgets subpath.
 */

const packageSpecifiers = ['./src', '@openedx/frontend-app-authoring'];
const widgetsSpecifier = '@openedx/frontend-app-authoring/widgets';

/** The module a README import names, relative to `src/`: `index` for the package, `widgets` for its widgets. */
const moduleOf = (specifier: string): string | undefined => {
  if (packageSpecifiers.includes(specifier)) {
    return 'index';
  }
  if (specifier === widgetsSpecifier) {
    return 'widgets';
  }
  return undefined;
};

const sourceFiles = readdirSync(__dirname, { recursive: true }) as string[];

const readmes = sourceFiles.filter((file) => path.basename(file) === 'README.md').sort();

// The code a README shows, as it reads after its diffs are applied: removed lines dropped, diff markers stripped.
const readmeCode = (text: string) => {
  const lines: string[] = [];
  let fence: string | null = null;
  text.split('\n').forEach((line) => {
    const opening = /^```(\w*)/.exec(line);
    if (opening) {
      fence = fence === null ? opening[1] : null;
      return;
    }
    if (fence === null) {
      return;
    }
    if (fence !== 'diff') {
      lines.push(line);
    } else if (!line.startsWith('-')) {
      lines.push(line.slice(1));
    }
  });
  return lines.join('\n');
};

interface ReadmeImport {
  readme: string;
  module: string;
  name: string;
  isType: boolean;
}

/** The package's imports in a README's code, and the statements that import from it any other way. */
const findImports = (readme: string, code: string) => {
  const found: ReadmeImport[] = [];
  const other: { readme: string; statement: string; }[] = [];
  [...code.matchAll(/import\s+([^;]*?)\s+from\s+'([^']+)'/g)].forEach(([statement, clause, specifier]) => {
    const module = moduleOf(specifier);
    const deep = specifier.startsWith('@src/') || packageSpecifiers.some((p) => specifier.startsWith(`${p}/`));
    const named = /^(type\s+)?\{([^}]*)\}$/.exec(clause);
    if ((deep && !module) || (module && !named)) {
      other.push({ readme, statement });
      return;
    }
    if (!module || !named) {
      return;
    }
    named[2].split(',').map((entry) => entry.trim()).filter(Boolean).forEach((entry) => {
      const [, typeKeyword, name] = /^(type\s+)?(\w+)/.exec(entry) ?? [];
      found.push({ readme, module, name, isType: !!named[1] || !!typeKeyword });
    });
  });
  return { found, other };
};

const imports: ReadmeImport[] = [];
const otherImports: { readme: string; statement: string; }[] = [];

readmes.forEach((readme) => {
  const { found, other } = findImports(readme, readmeCode(readFileSync(path.join(__dirname, readme), 'utf8')));
  imports.push(...found);
  otherImports.push(...other);
});

// `tests/readmeTypes.ts` lists the types by module: one `import type { ... } from '../<module>';` each.
const readmeTypesPath = path.join(__dirname, 'tests', 'readmeTypes.ts');
const readmeTypesSource = existsSync(readmeTypesPath) ? readFileSync(readmeTypesPath, 'utf8') : '';
const listedTypes = [...readmeTypesSource.matchAll(/import type \{([^}]*)\} from '\.\.\/([^']+)'/g)]
  .flatMap(([, names, module]) => (
    names.split(',').map((name) => name.trim()).filter(Boolean).map((name) => `${module}: ${name}`)
  ));

const valueImports = [...new Map(
  imports.filter(({ isType }) => !isType).map((entry) => [`${entry.readme} ${entry.module} ${entry.name}`, entry]),
).values()];
const typeNames = [
  ...new Set(
    imports.filter(({ isType }) => isType).map(({ module, name }) => `${module}: ${name}`),
  ),
].sort();

describe('the package index', () => {
  it('exports the app by name only, and its routes', () => {
    expect('default' in pkg).toBe(false);
    expect(pkg.authoringApp.appId).toBe('org.openedx.frontend.app.authoring');
    expect(pkg.authoringRoutes).toBe(pkg.authoringApp.routes);
  });

  it('finds the READMEs', () => {
    expect(readmes.length).toBeGreaterThan(0);
  });

  it('is, with the widgets subpath, the only module READMEs import from, by name', () => {
    expect(otherImports).toEqual([]);
  });

  // Not `it.each`, which fails on an empty table.
  valueImports.forEach(({ readme, module, name }) => {
    it(`exports ${name} from ${module} (${readme})`, () => {
      const exported = module === 'index' ? pkg : jest.requireActual(`./${module}`);
      expect(exported).toHaveProperty(name);
    });
  });

  it('lists every type the READMEs import in tests/readmeTypes.ts, and nothing else', () => {
    expect([...listedTypes].sort()).toEqual(typeNames);
  });

  it('reads the widgets subpath as the widgets index, and any other deep import as a stray', () => {
    const { found, other } = findImports(
      'example.md',
      [
        'import { authoringApp } from \'@openedx/frontend-app-authoring\';',
        'import type { CourseBarMenusSlotProps } from \'@openedx/frontend-app-authoring/widgets\';',
        'import { courseBarApp } from \'@openedx/frontend-app-authoring/widgets/CourseBar\';',
        'import { useContentMenuItems } from \'@openedx/frontend-app-authoring/widgets/CourseBar/hooks\';',
        'import { authoringApp } from \'@openedx/frontend-app-authoring/app\';',
      ].join('\n'),
    );
    expect(found).toEqual([
      { readme: 'example.md', module: 'index', name: 'authoringApp', isType: false },
      { readme: 'example.md', module: 'widgets', name: 'CourseBarMenusSlotProps', isType: true },
    ]);
    expect(other.map(({ statement }) => statement.replace(/^import .* from /, ''))).toEqual([
      '\'@openedx/frontend-app-authoring/widgets/CourseBar\'',
      '\'@openedx/frontend-app-authoring/widgets/CourseBar/hooks\'',
      '\'@openedx/frontend-app-authoring/app\'',
    ]);
  });
});

/*
 * The package build (`tsc` and `tsc-alias`) rewrites `@src/...` to relative paths, but not inside an `import()` that
 * carries a webpack comment. Such an import builds and passes tests here, where the alias resolves, but fails in every
 * site that installs the package. So dynamic imports use relative paths.
 */
describe('dynamic imports', () => {
  const sources = sourceFiles.filter((file) => /\.(js|jsx|ts|tsx)$/.test(file) && !/\.(test|spec)\./.test(file));
  const aliased = sources.filter((file) => (
    /import\(\s*(\/\*[\s\S]*?\*\/\s*)?['"`]@src\//.test(readFileSync(path.join(__dirname, file), 'utf8'))
  ));

  it('finds the source files', () => {
    expect(sources).toContain('routes.tsx');
  });

  it('never use the @src alias', () => {
    expect(aliased).toEqual([]);
  });
});

/*
 * The package build copies two kinds of file from `src/` into `dist/` next to the compiled code: stylesheets, and
 * whatever is under a directory named `assets`. An image imported from anywhere else is missing from the package. Its
 * import fails in every site that installs the package, even though everything builds and passes here.
 */
describe('imported static assets', () => {
  const sources = sourceFiles.filter((file) => /\.(js|jsx|ts|tsx)$/.test(file) && !/\.(test|spec)\./.test(file));
  const assetImport = /from\s+'([^']+\.(?:png|svg|jpe?g|gif|webp|ico|mp3|mp4|webm|woff2?|ttf|otf|eot))'/g;
  const imported = sources.flatMap((file) => (
    [...readFileSync(path.join(__dirname, file), 'utf8').matchAll(assetImport)].map(([, specifier]) => ({
      file,
      specifier,
    }))
  ));

  it('finds some', () => {
    expect(imported.length).toBeGreaterThan(0);
  });

  it('live under a directory named assets', () => {
    expect(imported.filter(({ specifier }) => !specifier.split('/').includes('assets'))).toEqual([]);
  });
});

/*
 * `package.json` says only stylesheets have side effects, so a bundler may drop any other module of this package whose
 * exports nobody uses. A module imported only to run (`import './registerSomething';`) is such a module. It is in the
 * bundle here and in tests, but silently missing from every site. Import what the module exports and call it instead.
 */
describe('imports made only for their side effects', () => {
  const sources = sourceFiles.filter((file) => /\.(js|jsx|ts|tsx)$/.test(file) && !/\.(test|spec)\./.test(file));
  const bareImport = /^import\s+['"]((?:\.{1,2}|@src)\/[^'"]+)['"]/gm;
  const imported = sources.flatMap((file) => (
    [...readFileSync(path.join(__dirname, file), 'utf8').matchAll(bareImport)].map(([, specifier]) => ({
      file,
      specifier,
    }))
  ));

  it('finds the stylesheet ones', () => {
    expect(imported).toContainEqual({ file: 'Main.tsx', specifier: './style.scss' });
  });

  it('are stylesheets, never one of the package\'s own modules', () => {
    expect(imported.filter(({ specifier }) => !/\.s?css$/.test(specifier))).toEqual([]);
  });
});

/*
 * A site's build runs `@formatjs/ts-transformer` over this package's code. The transformer rewrites every message
 * descriptor written inline in a `defineMessages()`, `defineMessage()` or `formatMessage()` call
 * (`intl.formatMessage()` included), or as the props of a `<FormattedMessage>`. It keeps only the parts that are
 * literals:
 *
 * - a `defaultMessage` built at run time is dropped, and the message shows its ID instead;
 * - a non-literal `id` becomes a hash;
 * - spreads are dropped.
 *
 * The parts that are not literals cannot be extracted for translation, and neither can a descriptor built at run time
 * anywhere else. Tests do not run the transformer, so none of this shows here. So descriptors are written out in
 * literals, and a value that varies goes in an ICU placeholder (`{maxLength}`), passed at the call site.
 */
describe('message descriptors', () => {
  // The names the transformer looks for.
  const singularNames = new Set(['FormattedMessage', 'defineMessage', 'formatMessage', '$formatMessage', '$t']);
  const methodNames = new Set(['formatMessage', '$formatMessage']);
  const descriptorKeys = new Set(['id', 'defaultMessage', 'description']);
  const scriptKinds: Record<string, ts.ScriptKind> = {
    '.js': ts.ScriptKind.JS,
    '.jsx': ts.ScriptKind.JSX,
    '.ts': ts.ScriptKind.TS,
    '.tsx': ts.ScriptKind.TSX,
  };

  /*
   * Files whose descriptors are built at run time on purpose. They are passed to `formatMessage` by reference, out of
   * the transformer's reach. An inline descriptor is never excused.
   */
  const runTimeDescriptors: Record<string, string> = {
    'editors/data/constants/video.js': 'the transcript language names, a table of about 180',
  };

  // What the transformer reads: a string literal, a template without substitutions, or string literals joined by `+`.
  const isConcatenation = (node: ts.Node): boolean => (
    ts.isBinaryExpression(node) && node.operatorToken.kind === ts.SyntaxKind.PlusToken
    && ts.isStringLiteral(node.right) && (ts.isStringLiteral(node.left) || isConcatenation(node.left))
  );
  const isLiteral = (node: ts.Node) => (
    ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || isConcatenation(node)
  );

  const propertyName = (property: ts.ObjectLiteralElementLike) => (
    property.name && (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name))
      ? property.name.text
      : undefined
  );

  // `PropTypes.shape({ defaultMessage: PropTypes.string })` describes a descriptor: it is not one.
  const isPropTypesShape = (node: ts.Node) => (
    ts.isCallExpression(node.parent) && ts.isPropertyAccessExpression(node.parent.expression)
    && ['shape', 'exact'].includes(node.parent.expression.name.text)
  );

  const findDynamicDescriptors = (file: string, text: string) => {
    const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, scriptKinds[path.extname(file)]);
    const found: { where: string; inline: boolean; }[] = [];
    const checked = new Set<ts.Node>();
    const report = (node: ts.Node, problem: string, inline: boolean) => {
      const { line } = source.getLineAndCharacterOfPosition(node.getStart(source));
      found.push({ where: `${file}:${line + 1}: ${problem}`, inline });
    };

    const checkObject = (object: ts.ObjectLiteralExpression, context: string, inline: boolean) => {
      checked.add(object);
      object.properties.forEach((property) => {
        const name = propertyName(property);
        if (ts.isSpreadAssignment(property)) {
          report(property, `a spread in ${context}`, inline);
        } else if (name === undefined) {
          report(property, `a computed key in ${context}`, inline);
        } else if (!ts.isPropertyAssignment(property)) {
          report(property, `a shorthand or method ${name} in ${context}`, inline);
        } else if (descriptorKeys.has(name) && !isLiteral(property.initializer)) {
          report(property, `a non-literal ${name} in ${context}`, inline);
        }
      });
    };

    const visit = (node: ts.Node) => {
      if (ts.isCallExpression(node)) {
        const callee = node.expression;
        const [argument] = node.arguments;
        const name = ts.isIdentifier(callee) ? callee.text : undefined;
        const method = ts.isPropertyAccessExpression(callee) ? callee.name.text : undefined;
        if (name === 'defineMessages') {
          const object = argument && ts.isAsExpression(argument) ? argument.expression : argument;
          if (!object || !ts.isObjectLiteralExpression(object)) {
            report(node, 'a defineMessages() argument that is not an object literal', true);
          } else {
            // The transformer matches entries to what it read from them by position, so one it cannot read shifts the
            // rest.
            object.properties.forEach((entry) => {
              if (ts.isPropertyAssignment(entry) && ts.isObjectLiteralExpression(entry.initializer)) {
                checkObject(entry.initializer, 'defineMessages()', true);
              } else {
                report(entry, 'a defineMessages() entry that is not an object literal', true);
              }
            });
          }
        } else if (
          argument && ts.isObjectLiteralExpression(argument)
          && ((name && singularNames.has(name)) || (method && methodNames.has(method)))
        ) {
          checkObject(argument, `${name ?? method}()`, true);
        }
      } else if (
        (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node))
        && ts.isIdentifier(node.tagName) && singularNames.has(node.tagName.text)
      ) {
        const tag = node.tagName.text;
        const { properties } = node.attributes;
        const keyed = properties.filter((attribute): attribute is ts.JsxAttribute => (
          ts.isJsxAttribute(attribute) && ts.isIdentifier(attribute.name) && descriptorKeys.has(attribute.name.text)
        ));
        // `<FormattedMessage {...messages.foo} />` alone is left as it is.
        if (keyed.length > 0) {
          properties.filter(ts.isJsxSpreadAttribute).forEach((attribute) => {
            report(attribute, `a spread next to descriptor props on <${tag}>`, true);
          });
          keyed.forEach((attribute) => {
            const value = attribute.initializer && ts.isJsxExpression(attribute.initializer)
              ? attribute.initializer.expression
              : attribute.initializer;
            if (!value || !isLiteral(value)) {
              report(attribute, `a non-literal ${attribute.name.getText(source)} on <${tag}>`, true);
            }
          });
        }
      } else if (
        ts.isObjectLiteralExpression(node) && !checked.has(node) && !isPropTypesShape(node)
        && node.properties.some((property) => propertyName(property) === 'defaultMessage')
      ) {
        checkObject(node, 'a descriptor', false);
      }
      ts.forEachChild(node, visit);
    };
    visit(source);

    return {
      count: checked.size,
      problems: found.filter(({ inline }) => inline || !(file in runTimeDescriptors)).map(({ where }) => where),
      excused: found.filter(({ inline }) => !inline && file in runTimeDescriptors).length,
    };
  };

  const sources = sourceFiles.filter((file) => /\.(js|jsx|ts|tsx)$/.test(file) && !/\.(test|spec)\./.test(file));
  const results = new Map(sources.map((file) => [
    file,
    findDynamicDescriptors(file, readFileSync(path.join(__dirname, file), 'utf8')),
  ]));

  it('finds the descriptors', () => {
    expect([...results.values()].reduce((total, { count }) => total + count, 0)).toBeGreaterThan(1000);
  });

  it('are written out in literals', () => {
    expect([...results.values()].flatMap(({ problems }) => problems)).toEqual([]);
  });

  it.each(Object.keys(runTimeDescriptors))('are built at run time in %s, as listed', (file) => {
    expect(results.get(file)?.excused).toBeGreaterThan(0);
  });

  // Regression cases: shapes that lose their English text, or never get it extracted.
  it.each([
    [
      'generic/create-or-rerun-course/messages.ts',
      'const messages = defineMessages({ a: { id: \'a\', defaultMessage: `At most ${MAX} characters.` } });',
    ],
    [
      'editors/data/constants/video.js',
      'intl.formatMessage({ id: `language.${code}`, defaultMessage: languages[code], description: \'A language\' });',
    ],
    [
      'editors/containers/ProblemEditor/components/EditProblemView/SettingsWidget/settingsComponents/ShowAnswerCard.jsx',
      'name = { ...name, defaultMessage: `${name.defaultMessage} (Default)` }; intl.formatMessage(name);',
    ],
    ['Example.jsx', '<FormattedMessage id="a" defaultMessage={text} />;'],
    ['Example.jsx', '<FormattedMessage {...messages.a} defaultMessage="A" />;'],
    ['example.ts', 'defineMessages({ ...otherMessages, a: { id: \'a\', defaultMessage: \'A\' } });'],
    ['example.ts', 'defineMessage({ id: `a.${key}`, defaultMessage: \'A\' });'],
  ])('fails on %s: %s', (file, code) => {
    expect(findDynamicDescriptors(file, code).problems).not.toEqual([]);
  });
});
