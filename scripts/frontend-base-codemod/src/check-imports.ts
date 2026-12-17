/**
 * Checks that every name imported from `@openedx/frontend-base` under the given paths is a root export of
 * frontend-base, and that names imported as values are values there (not only types). Run from the repository root:
 *
 *   node scripts/frontend-base-codemod/src/check-imports.ts [--frontend-base <dir or entry file>] [paths...]
 *
 * frontend-base is looked up in `node_modules/@openedx/frontend-base` unless `--frontend-base` points at a checkout
 * (its `index.ts`) or an unpacked package (its `dist/index.d.ts`).
 */
import fs from 'node:fs';
import path from 'node:path';
import jscodeshift from 'jscodeshift';
import { usedAsValue } from './context.ts';
import { findFrontendBaseEntry, listExports } from './exports.ts';
import { parserFor } from './parser.ts';
import { FRONTEND_BASE, SOURCE_EXTENSIONS } from './tables.ts';

function walk(dir: string, repoRoot: string, files: string[]) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(repoRoot, full).split(path.sep).join('/');
    if (entry.isDirectory()) {
      if (entry.name !== 'node_modules' && entry.name !== 'dist') {
        walk(full, repoRoot, files);
      }
    } else if (SOURCE_EXTENSIONS.includes(path.extname(entry.name)) && !entry.name.endsWith('.d.ts')) {
      files.push(rel);
    }
  }
}

function main() {
  const repoRoot = process.cwd();
  const argv = process.argv.slice(2);
  let override: string | undefined;
  const inputs: string[] = [];
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--frontend-base') {
      override = argv[i += 1];
    } else {
      inputs.push(argv[i]);
    }
  }
  if (inputs.length === 0) {
    inputs.push('src');
  }
  const entry = findFrontendBaseEntry(repoRoot, override);
  if (!entry) {
    console.error('Cannot find frontend-base: install it, or pass --frontend-base <checkout or package dir>.');
    process.exit(2);
  }
  const exports = listExports(entry);
  console.log(`frontend-base: ${entry} (${exports.size} root exports)`);

  const files: string[] = [];
  for (const input of inputs) {
    if (fs.statSync(input).isDirectory()) {
      walk(path.resolve(input), repoRoot, files);
    } else {
      files.push(input);
    }
  }

  const problems: string[] = [];
  const used = new Map<string, number>();
  for (const file of files) {
    const source = fs.readFileSync(path.join(repoRoot, file), 'utf8');
    if (!source.includes(FRONTEND_BASE)) {
      continue;
    }
    const j = jscodeshift.withParser(parserFor(file));
    const root = j(source);
    root.find(j.ImportDeclaration, { source: { value: FRONTEND_BASE } }).forEach((p) => {
      const declaration = p.node;
      for (const specifier of declaration.specifiers ?? []) {
        if (specifier.type !== 'ImportSpecifier') {
          continue;
        }
        const { name } = specifier.imported as { name: string; };
        used.set(name, (used.get(name) ?? 0) + 1);
        const info = exports.get(name);
        const asType = declaration.importKind === 'type' ||
          (specifier as { importKind?: string; }).importKind === 'type';
        if (!info) {
          problems.push(`${file}: ${name} is not exported by frontend-base`);
        } else if (!asType && !info.isValue && usedAsValue(root, specifier.local!.name as string)) {
          problems.push(`${file}: ${name} is only a type in frontend-base, but is used as a value`);
        }
      }
    });
  }

  console.log(`Checked ${files.length} files.`);
  console.log(`Names imported from ${FRONTEND_BASE}:`);
  for (const [name, count] of [...used].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
    console.log(`  ${String(count).padStart(5)}  ${name}${exports.has(name) ? '' : '  (missing)'}`);
  }
  if (problems.length > 0) {
    console.error(`\n${problems.length} problems:\n  ${problems.join('\n  ')}`);
    process.exit(1);
  }
  console.log('\nAll imported names exist in frontend-base.');
}

main();
