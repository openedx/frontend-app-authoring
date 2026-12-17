/**
 * Unit tests for the tables and helpers the rules rely on.
 *
 * (node:test's `describe` and `test` return promises the runner tracks itself, hence the `void`s.)
 */
import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, test } from 'node:test';
import jscodeshift from 'jscodeshift';
import { areaFor, isSameMarker, isTestFile, scanMarkers, usedAsValue } from '../src/context.ts';
import { findFrontendBaseEntry, listExports } from '../src/exports.ts';
import { isSkipped } from '../src/files.ts';
import { parserFor } from '../src/parser.ts';
import { classifyKey, mapPlatformName, PLATFORM_NAMES } from '../src/tables.ts';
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
