import { existsSync, readdirSync, readFileSync } from 'fs';
import path from 'path';

import * as pkg from './index';

/*
 * A README under src/ shows imports from the package: `./src` in a diff against this package's `site.config.dev.tsx`,
 * `@openedx/frontend-app-authoring` elsewhere. Each value name it imports must be exported by the package index. Each
 * type name must be listed in `tests/readmeTypes.ts`, which the type-check compiles against the index (create the file
 * when the first README imports a type: `import type { SomeSlotProps } from '../index';`).
 */

const packageSpecifiers = ['./src', '@openedx/frontend-app-authoring'];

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
  name: string;
  isType: boolean;
}

const imports: ReadmeImport[] = [];
const otherImports: { readme: string; statement: string; }[] = [];

readmes.forEach((readme) => {
  const code = readmeCode(readFileSync(path.join(__dirname, readme), 'utf8'));
  [...code.matchAll(/import\s+([^;]*?)\s+from\s+'([^']+)'/g)].forEach(([statement, clause, specifier]) => {
    const fromPackage = packageSpecifiers.includes(specifier);
    const deep = specifier.startsWith('@src/') || packageSpecifiers.some((p) => specifier.startsWith(`${p}/`));
    const named = /^(type\s+)?\{([^}]*)\}$/.exec(clause);
    if (deep || (fromPackage && !named)) {
      otherImports.push({ readme, statement });
      return;
    }
    if (!fromPackage || !named) {
      return;
    }
    named[2].split(',').map((entry) => entry.trim()).filter(Boolean).forEach((entry) => {
      const [, typeKeyword, name] = /^(type\s+)?(\w+)/.exec(entry) ?? [];
      imports.push({ readme, name, isType: !!named[1] || !!typeKeyword });
    });
  });
});

const readmeTypesPath = path.join(__dirname, 'tests', 'readmeTypes.ts');
const readmeTypesSource = existsSync(readmeTypesPath) ? readFileSync(readmeTypesPath, 'utf8') : '';
const listedTypes = (/import type \{([^}]*)\}/.exec(readmeTypesSource)?.[1] ?? '')
  .split(',').map((name) => name.trim()).filter(Boolean);

const valueImports = [...new Map(
  imports.filter(({ isType }) => !isType).map((entry) => [`${entry.readme} ${entry.name}`, entry]),
).values()];
const typeNames = [...new Set(imports.filter(({ isType }) => isType).map(({ name }) => name))].sort();

describe('the package index', () => {
  it('exports the app, as the default and by name, and its routes', () => {
    expect(pkg.default).toBe(pkg.authoringApp);
    expect(pkg.authoringApp.appId).toBe('org.openedx.frontend.app.authoring');
    expect(pkg.authoringRoutes).toBe(pkg.authoringApp.routes);
  });

  it('finds the READMEs', () => {
    expect(readmes.length).toBeGreaterThan(0);
  });

  it('is the only module READMEs import from, by name', () => {
    expect(otherImports).toEqual([]);
  });

  // `it.each` fails on an empty table, and no README imports from the package yet.
  valueImports.forEach(({ readme, name }) => {
    it(`exports ${name} (${readme})`, () => {
      expect(pkg).toHaveProperty(name);
    });
  });

  it('lists every type the READMEs import in tests/readmeTypes.ts, and nothing else', () => {
    expect([...listedTypes].sort()).toEqual(typeNames);
  });
});

/*
 * The package build (`tsc` and `tsc-alias`) rewrites `@src/...` to relative paths, but not inside an `import()` that
 * carries a webpack comment. Such an import builds and tests fine here, where the alias resolves, and then fails in
 * every site that installs the package. So dynamic imports are relative.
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
 * whatever is under a directory named `assets`. An image imported from anywhere else is missing from the package, and
 * the import fails in every site that installs it, while everything still builds and passes here.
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
 * `package.json` says only stylesheets have side effects, so a bundler is free to drop any other module of this
 * package whose exports nobody uses. A module imported only to run (`import './registerSomething';`) is exactly that:
 * it is in the bundle here and in tests, and silently gone from every site. Import what the module exports and call
 * it instead.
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
