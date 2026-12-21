/**
 * Unit tests for the tables and helpers the rules rely on.
 *
 * (node:test's `describe` and `test` return promises the runner tracks itself, hence the `void`s.)
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import jscodeshift from 'jscodeshift';
import ts from 'typescript';
import { areaFor, isSameMarker, isTestFile, scanMarkers, unboundNames, usedAsValue } from '../src/context.ts';
import { findFrontendBaseEntry, listExports } from '../src/exports.ts';
import { isSkipped } from '../src/files.ts';
import { parserFor } from '../src/parser.ts';
import { classifyKey, mapPlatformName, PLATFORM_NAMES, RESTORABLE_IMPORTS } from '../src/tables.ts';
import { transformSource } from '../src/transform.ts';

const here = path.dirname(new URL(import.meta.url).pathname);
const repoRoot = path.resolve(here, '..', '..', '..');

void describe('classifyKey', () => {
  void test('site config keys map to their camelCase field', () => {
    assert.deepEqual(classifyKey('STUDIO_BASE_URL'), { kind: 'site', field: 'cmsBaseUrl' });
    assert.deepEqual(classifyKey('SITE_NAME'), { kind: 'site', field: 'siteName' });
    assert.deepEqual(classifyKey('LOGOUT_URL'), { kind: 'site', field: 'logoutUrl' });
  });
  void test('the other kinds', () => {
    assert.equal(classifyKey('ENABLE_ASSETS_PAGE').kind, 'app');
    assert.equal(classifyKey('ADMIN_CONSOLE_URL').kind, 'role');
    assert.equal(classifyKey('PUBLIC_PATH').kind, 'publicPath');
    assert.equal(classifyKey('HOTJAR_APP_ID').kind, 'dropped');
    assert.equal(classifyKey('LOGO_URL').kind, 'dropped');
    assert.equal(classifyKey('pluginSlots').kind, 'dropped');
    assert.equal(classifyKey('NODE_ENV').kind, 'nodeEnv');
    assert.equal(classifyKey('MFE_NAME').kind, 'unknown');
  });
});

void describe('mapPlatformName', () => {
  void test('renames and drops', () => {
    assert.deepEqual(mapPlatformName('react', 'AppProvider'), { known: true, target: 'SiteProvider' });
    assert.deepEqual(mapPlatformName('logging', 'configure'), { known: true, target: 'configureLogging' });
    assert.deepEqual(mapPlatformName('', 'getConfig'), { known: true, target: null });
    assert.deepEqual(mapPlatformName('', 'injectIntl'), { known: false });
  });
  void test('an unknown subpath falls back to the name, except for the ambiguous configure', () => {
    assert.deepEqual(mapPlatformName('i18n/lib', 'useIntl'), { known: true, target: 'useIntl' });
    assert.deepEqual(mapPlatformName('dist/x', 'configure'), { known: false });
  });
});

void describe('files and markers', () => {
  void test('areaFor', () => {
    assert.equal(areaFor('src/course-outline/CourseOutline.tsx'), 'course-outline');
    assert.equal(areaFor('src/utils.tsx'), 'src');
    assert.equal(areaFor('plugins/course-apps/live/Settings.jsx'), 'plugins');
  });
  void test('isTestFile', () => {
    assert.equal(isTestFile('src/a/B.test.tsx'), true);
    assert.equal(isTestFile('src/a/__mocks__/b.js'), true);
    assert.equal(isTestFile('src/editors/containers/VideoEditor/videoEditorTestRender.tsx'), true);
    assert.equal(isTestFile('src/editors/containers/ProblemEditor/problemEditorTestUtils.tsx'), true);
    assert.equal(isTestFile('src/editors/containers/ProblemEditor/data/mockData/olxTestData.js'), true);
    assert.equal(isTestFile('src/testUtils.tsx'), true);
    assert.equal(isTestFile('src/setupTestEnv.js'), true);
    assert.equal(isTestFile('src/a/B.spec.ts'), true);
    assert.equal(isTestFile('src/a/__tests__/b.ts'), true);
    assert.equal(isTestFile('src/data/apiHooks.mock.ts'), true);
    assert.equal(isTestFile('src/data/api.mocks.ts'), true);
    assert.equal(isTestFile('src/a/latest.ts'), false);
    assert.equal(isTestFile('src/a/B.tsx'), false);
    // Production code named after the split_test block.
    assert.equal(isTestFile('src/course-unit/legacy-sidebar/SplitTestSidebarInfo.tsx'), false);
    assert.equal(isTestFile('src/a/contestant.ts'), false);
  });
  void test('isSameMarker ignores the area', () => {
    const comment = (value: string) => ({ value });
    const full = 'FB-TODO(widgets): port to the Slot API (F8)';
    assert.equal(isSameMarker(comment(' FB-TODO(plugins): port to the Slot API (F8)'), full), true);
    assert.equal(isSameMarker(comment(' FB-TODO(widgets): port to the Slot API (F8) '), full), true);
    assert.equal(isSameMarker(comment(' FB-TODO(widgets): Studio header/footer is removed (F7)'), full), false);
    assert.equal(isSameMarker(comment(' port to the Slot API (F8)'), full), false);
  });
  void test('isSkipped', () => {
    assert.equal(isSkipped('src/index.jsx'), true);
    assert.equal(isSkipped('src/head/Head.jsx'), true);
    assert.equal(isSkipped('src/i18n/index.ts'), true);
    assert.equal(isSkipped('src/editors/setupEditorTest.js'), true);
    assert.equal(isSkipped('src/editors/hooks.ts'), false);
    assert.equal(isSkipped('plugins/course-apps/live/node_modules/x/index.js'), true);
  });
  void test('scanMarkers reads both comment forms', () => {
    const source = [
      '// FB-TODO(course-team): resolve the adminConsole route role instead of ADMIN_CONSOLE_URL',
      '  {/* FB-TODO(course-team): PUBLIC_PATH is gone: build this link as a router path */}',
    ].join('\n');
    assert.deepEqual(scanMarkers(source), [
      ['course-team', 'resolve the adminConsole route role instead of ADMIN_CONSOLE_URL'],
      ['course-team', 'PUBLIC_PATH is gone: build this link as a router path'],
    ]);
  });
});

void describe('plugin-slots rule', () => {
  void test('does nothing until src/plugin-slots is renamed', () => {
    const source = 'import CourseVideosSlot from \'@src/plugin-slots/CourseVideosSlot\';\n';
    const result = transformSource(source, '/repo/src/files-and-videos/VideosPage.tsx', {
      repoRoot: '/repo',
      slotsRenamed: false,
    });
    assert.equal(result.changed, false);
  });
});

void describe('in-app-paths rule', () => {
  const source = [
    'import { redirect } from \'react-router-dom\';',
    'export const loader = () => redirect(\'/course/abc\');',
    '',
  ].join('\n');
  const options = { repoRoot: '/repo', slotsRenamed: false };
  void test('leaves the route definitions alone', () => {
    assert.equal(transformSource(source, '/repo/src/routes.tsx', options).changed, false);
  });
  void test('wraps the same code anywhere else', () => {
    const result = transformSource(source, '/repo/src/course-unit/loaders.ts', options);
    assert.equal(result.changed, true);
    assert.deepEqual(result.changedRules, ['in-app-paths']);
    assert.match(result.output, /redirect\(getAuthoringPath\('\/course\/abc'\)\)/);
  });
});

void describe('usedAsValue', () => {
  const parse = (source: string) => jscodeshift.withParser(parserFor('x.tsx'))(source);
  void test('a name only used as a type is not used as a value', () => {
    const root = parse([
      'import { App, RoleRouteObject, SiteConfig } from \'@openedx/frontend-base\';',
      'const app: App = {};',
      'const routes: RoleRouteObject[] = [];',
      'const pick: Pick<RoleRouteObject, \'loader\'> = {};',
      'let cached: { siteConfig: SiteConfig; } | null = null;',
      'interface X extends SiteConfig {}',
    ].join('\n'));
    assert.equal(usedAsValue(root, 'App'), false);
    assert.equal(usedAsValue(root, 'RoleRouteObject'), false);
    assert.equal(usedAsValue(root, 'SiteConfig'), false);
  });
  void test('a call, a JSX element, a re-export or a property value is a value use', () => {
    assert.equal(usedAsValue(parse('import { App } from \'x\';\nApp();'), 'App'), true);
    assert.equal(usedAsValue(parse('import { App } from \'x\';\nconst y = <App />;'), 'App'), true);
    assert.equal(usedAsValue(parse('import { App } from \'x\';\nexport { App };'), 'App'), true);
    assert.equal(usedAsValue(parse('import { App } from \'x\';\nconst y = { a: App };'), 'App'), true);
    assert.equal(usedAsValue(parse('import { App } from \'x\';\nconst y = { App: 1 };'), 'App'), false);
  });
});

void describe('unboundNames', () => {
  const unbound = (source: string, names: string[]) =>
    Object.fromEntries(unboundNames(jscodeshift.withParser(parserFor('x.tsx'))(source), new Set(names)));
  void test('reads in calls, JSX, shorthand properties, defaults, mock factories and types', () => {
    assert.deepEqual(unbound('getSiteConfig();', ['getSiteConfig']), { getSiteConfig: { typeOnly: false } });
    assert.deepEqual(unbound('const x = <ErrorPage />;', ['ErrorPage']), { ErrorPage: { typeOnly: false } });
    assert.deepEqual(unbound('const x = { appId };', ['appId']), { appId: { typeOnly: false } });
    assert.deepEqual(unbound('function f(a = appId) {}', ['appId']), { appId: { typeOnly: false } });
    assert.deepEqual(unbound('jest.mock(\'x\', () => ({ a: () => appId }));', ['appId']), {
      appId: { typeOnly: false },
    });
    assert.deepEqual(
      unbound('let i: IntlShape;\ntype T = Pick<IntlConfig, \'locale\'>;', ['IntlShape', 'IntlConfig']),
      {
        IntlShape: { typeOnly: true },
        IntlConfig: { typeOnly: true },
      },
    );
    assert.deepEqual(unbound('let i: IntlShape = createIntl(IntlShape);', ['IntlShape']), {
      IntlShape: { typeOnly: false },
    });
  });
  void test('names that are not reads', () => {
    const names = ['appId', 'auth', 'publish', 'getSiteConfig'];
    assert.deepEqual(unbound('x.appId; x?.auth; const o = { appId: 1, publish() {} };', names), {});
    assert.deepEqual(unbound('class A { appId = 1; #auth = 2; publish() {} }', names), {});
    assert.deepEqual(unbound('const x = <Foo appId={1} />; const y = <auth />;', names), {});
    assert.deepEqual(unbound('const s = \'appId getSiteConfig()\'; // appId', names), {});
    assert.deepEqual(unbound('export { appId } from \'./a\'; export * as auth from \'./b\';', names), {});
    assert.deepEqual(unbound('import { appId as id } from \'./a\';\nexport { id as publish };', names), {});
    assert.deepEqual(unbound('appId: for (;;) { break appId; }', names), {});
    assert.deepEqual(unbound('type T = { appId: string; publish(): void; };', names), {});
  });
  void test('a name bound anywhere in the file is left alone', () => {
    const names = ['appId', 'auth', 'IntlShape'];
    assert.deepEqual(unbound('import { appId } from \'@src/constants\';\nappId;', names), {});
    assert.deepEqual(unbound('export const appId = \'x\';\nappId;', names), {});
    assert.deepEqual(unbound('const f = (appId) => appId;\nappId;', names), {});
    assert.deepEqual(unbound('const { a: [auth = 1] } = x;\nauth;', names), {});
    assert.deepEqual(unbound('try {} catch (auth) {}\nauth;', names), {});
    assert.deepEqual(unbound('type F = (appId: string) => void;\nappId;', names), {});
    assert.deepEqual(unbound('function f<IntlShape>(x: IntlShape) {}\nlet y: IntlShape;', names), {});
    assert.deepEqual(unbound('interface IntlShape {}\nlet y: IntlShape;', names), {});
    assert.deepEqual(unbound('auth = 1;', names), {});
  });
});

void describe('RESTORABLE_IMPORTS', () => {
  void test('maps the table\'s targets and the names the rules add to where they come from', () => {
    assert.equal(RESTORABLE_IMPORTS.get('getSiteConfig'), '@openedx/frontend-base');
    assert.equal(RESTORABLE_IMPORTS.get('mergeAppConfig'), '@openedx/frontend-base');
    assert.equal(RESTORABLE_IMPORTS.get('SiteProvider'), '@openedx/frontend-base');
    assert.equal(RESTORABLE_IMPORTS.get('IntlShape'), '@openedx/frontend-base');
    assert.equal(RESTORABLE_IMPORTS.get('getAuthoringConfig'), '@src/config');
    assert.equal(RESTORABLE_IMPORTS.get('appId'), '@src/constants');
    assert.equal(RESTORABLE_IMPORTS.get('getAuthoringPath'), '@src/paths');
    // Legacy names that were renamed, or have no counterpart, are not restored.
    assert.equal(RESTORABLE_IMPORTS.has('AppProvider'), false);
    assert.equal(RESTORABLE_IMPORTS.has('getConfig'), false);
    assert.equal(RESTORABLE_IMPORTS.has('history'), false);
  });

  // The repository's own compiler options (DOM, ESNext, the Jest types), plus Node's, with its global declaration
  // files: a name declared there needs no import, so restoring one would be wrong.
  const tsconfig = path.join(repoRoot, 'tsconfig.json');
  const installed = fs.existsSync(path.join(repoRoot, 'node_modules', '@types', 'jest'));
  void test('no name is a global TypeScript resolves without an import', { skip: !installed }, () => {
    const config = ts.getParsedCommandLineOfConfigFile(tsconfig, {}, {
      ...ts.sys,
      onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
        throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
      },
    })!;
    const options = { ...config.options, types: [...(config.options.types ?? []), 'node'] };
    const probe = path.join(repoRoot, 'src', 'restorable-imports-probe.ts');
    const host = ts.createCompilerHost(options);
    const getSourceFile = host.getSourceFile.bind(host);
    host.getSourceFile = (fileName, languageVersion, ...rest) =>
      fileName === probe
        ? ts.createSourceFile(fileName, 'export {};\n', languageVersion)
        : getSourceFile(fileName, languageVersion, ...rest);
    const declarations = config.fileNames.filter((file) => file.endsWith('.d.ts'));
    const program = ts.createProgram([probe, ...declarations], options, host);
    const checker = program.getTypeChecker();
    const flags = ts.SymbolFlags.Value | ts.SymbolFlags.Type | ts.SymbolFlags.Namespace;
    const globals = new Set(
      checker.getSymbolsInScope(program.getSourceFile(probe)!, flags).map((symbol) => symbol.getName()),
    );
    // A sanity check that the libraries loaded.
    for (const name of ['document', 'window', 'process', 'jest', 'describe', 'Intl', 'name', 'history']) {
      assert.equal(globals.has(name), true, `${name} should be a global`);
    }
    assert.deepEqual([...RESTORABLE_IMPORTS.keys()].filter((name) => globals.has(name)), []);
  });
});

void describe('the name table against frontend-base', () => {
  // The installed package, or a checkout or unpacked package named by FRONTEND_BASE.
  const entry = findFrontendBaseEntry(repoRoot, process.env.FRONTEND_BASE);
  void test('every mapped name is a root export, and a value where the platform had one', { skip: !entry }, () => {
    const exports = listExports(entry!);
    const types = new Set(['IntlConfig', 'IntlShape', 'ResolvedIntlConfig']);
    const problems: string[] = [];
    for (const [subpath, table] of Object.entries(PLATFORM_NAMES)) {
      for (const [legacy, target] of Object.entries(table)) {
        if (target === null) {
          continue;
        }
        const info = exports.get(target);
        if (!info) {
          problems.push(`${subpath}:${legacy} -> ${target} is not exported`);
        } else if (!types.has(target) && !info.isValue) {
          problems.push(`${subpath}:${legacy} -> ${target} is only a type`);
        }
      }
    }
    assert.deepEqual(problems, []);
  });
});
