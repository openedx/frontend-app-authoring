import { readFileSync } from 'fs';
import path from 'path';

import {
  addAppConfigs,
  CurrentAppProvider,
  getSiteConfig,
  mergeAppConfig,
  mergeSiteConfig,
  setSiteConfig,
} from '@openedx/frontend-base';
import { act, renderHook } from '@testing-library/react';

import {
  appDefaultConfig,
  AuthoringConfig,
  defaultConfig,
  getAuthoringConfig,
  normalizeAuthoringConfig,
  useAuthoringConfig,
} from './config';
import { appId } from './constants';

// Compile time: `defaultConfig` has exactly the keys of `AuthoringConfig`, no more and no fewer.
type SameKeys<A, B> = [keyof A] extends [keyof B] ? ([keyof B] extends [keyof A] ? true : false) : false;
const defaultConfigKeysMatch: SameKeys<typeof defaultConfig, AuthoringConfig> = true;

const defaults: Record<string, unknown> = { ...defaultConfig };
const flagKeys = Object.keys(defaults).filter(key => typeof defaults[key] === 'boolean');

describe('normalizeAuthoringConfig', () => {
  // `'true'` in any case counts, so existing values of `ENABLE_UNIT_PAGE_NEW_DESIGN` and
  // `ENABLE_PROGRESS_GRAPH_SETTINGS` keep working.
  it.each([true, 'true', 'True', 'TRUE'])('reads the flag %p as on', (value) => {
    // One flag that defaults to false and one that defaults to true.
    expect(normalizeAuthoringConfig({ ENABLE_ACCESSIBILITY_PAGE: value }).ENABLE_ACCESSIBILITY_PAGE).toBe(true);
    expect(normalizeAuthoringConfig({ ENABLE_CERTIFICATE_PAGE: value }).ENABLE_CERTIFICATE_PAGE).toBe(true);
  });

  // Whatever the flag's default.
  it.each([false, 'false', 'False', ' true', '', '0', '1', 'no', 'yes', 0, 1, {}, []])(
    'reads the flag %p as off',
    (value) => {
      expect(normalizeAuthoringConfig({ ENABLE_ACCESSIBILITY_PAGE: value }).ENABLE_ACCESSIBILITY_PAGE).toBe(false);
      expect(normalizeAuthoringConfig({ ENABLE_CERTIFICATE_PAGE: value }).ENABLE_CERTIFICATE_PAGE).toBe(false);
    },
  );

  it.each([undefined, null])('gives the flag its default for %p', (value) => {
    // One flag that defaults to false and one that defaults to true.
    expect(normalizeAuthoringConfig({ ENABLE_ACCESSIBILITY_PAGE: value }).ENABLE_ACCESSIBILITY_PAGE).toBe(false);
    expect(normalizeAuthoringConfig({ ENABLE_CERTIFICATE_PAGE: value }).ENABLE_CERTIFICATE_PAGE).toBe(true);
  });

  it('returns a real boolean for every flag', () => {
    const allTrue = Object.fromEntries(flagKeys.map(key => [key, true]));
    expect(flagKeys).toHaveLength(11);
    expect(normalizeAuthoringConfig(Object.fromEntries(flagKeys.map(key => [key, 'true'])))).toMatchObject(allTrue);
  });

  it.each([
    [['conditional', 'itembank'], ['conditional', 'itembank']],
    [[], []],
    ['conditional,itembank', ['conditional', 'itembank']],
    [' conditional , itembank ,', ['conditional', 'itembank']],
    ['conditional', ['conditional']],
    ['', []],
  ])('reads LIBRARY_UNSUPPORTED_BLOCKS %p as %p', (value, expected) => {
    expect(normalizeAuthoringConfig({ LIBRARY_UNSUPPORTED_BLOCKS: value }).LIBRARY_UNSUPPORTED_BLOCKS).toEqual(
      expected,
    );
  });

  it.each([undefined, null])('gives LIBRARY_UNSUPPORTED_BLOCKS its default for %p', (value) => {
    const { LIBRARY_UNSUPPORTED_BLOCKS } = normalizeAuthoringConfig({ LIBRARY_UNSUPPORTED_BLOCKS: value });
    expect(LIBRARY_UNSUPPORTED_BLOCKS).toEqual(defaultConfig.LIBRARY_UNSUPPORTED_BLOCKS);
    // A copy, so that a caller cannot change the default.
    expect(LIBRARY_UNSUPPORTED_BLOCKS).not.toBe(defaultConfig.LIBRARY_UNSUPPORTED_BLOCKS);
  });

  it('passes other values through, and gives missing ones their default', () => {
    const gating = { upload: ['agreement1'] };
    const normalized = normalizeAuthoringConfig({
      SUPPORT_URL: 'https://support.example.com',
      AGREEMENT_GATING: gating,
      STUDIO_SHORT_NAME: null,
    });
    expect(normalized.SUPPORT_URL).toBe('https://support.example.com');
    expect(normalized.AGREEMENT_GATING).toBe(gating);
    expect(normalized.STUDIO_SHORT_NAME).toBe('Studio');
    expect(normalized.EXAMS_BASE_URL).toBeNull();
  });

  it('is the default config when nothing is set, and leaves out unknown keys', () => {
    expect(normalizeAuthoringConfig({ SOME_OTHER_APP_KEY: 'x' })).toEqual(defaultConfig);
  });
});

describe('getAuthoringConfig', () => {
  afterEach(() => {
    mergeAppConfig(appId, { ENABLE_ACCESSIBILITY_PAGE: null, LIBRARY_UNSUPPORTED_BLOCKS: null });
    mergeSiteConfig({ commonAppConfig: { MEILISEARCH_ENABLED: null } });
  });

  it('makes an unknown key a type error', () => {
    // @ts-expect-error: NOT_A_KEY is not in AuthoringConfig.
    expect(getAuthoringConfig().NOT_A_KEY).toBeUndefined();
  });

  it('normalizes the app config', () => {
    mergeAppConfig(appId, { ENABLE_ACCESSIBILITY_PAGE: 'true', LIBRARY_UNSUPPORTED_BLOCKS: 'conditional,itembank' });
    expect(getAuthoringConfig().ENABLE_ACCESSIBILITY_PAGE).toBe(true);
    expect(getAuthoringConfig().LIBRARY_UNSUPPORTED_BLOCKS).toEqual(['conditional', 'itembank']);
  });

  it('reads a key the LMS delivers through commonAppConfig', () => {
    expect(getAuthoringConfig().MEILISEARCH_ENABLED).toBe(false);
    mergeSiteConfig({ commonAppConfig: { MEILISEARCH_ENABLED: 'true' } });
    expect(getAuthoringConfig().MEILISEARCH_ENABLED).toBe(true);
  });

  it('builds the config once for as long as nothing changes, and shares it frozen', () => {
    const config = getAuthoringConfig();
    expect(getAuthoringConfig()).toBe(config);
    expect(Object.isFrozen(config)).toBe(true);
  });

  it('sees a change of the app config right away', () => {
    getAuthoringConfig();
    mergeAppConfig(appId, { ENABLE_ACCESSIBILITY_PAGE: true });
    expect(getAuthoringConfig().ENABLE_ACCESSIBILITY_PAGE).toBe(true);
    mergeAppConfig(appId, { ENABLE_ACCESSIBILITY_PAGE: false });
    expect(getAuthoringConfig().ENABLE_ACCESSIBILITY_PAGE).toBe(false);
  });

  it('sees a change of the site config right away', () => {
    getAuthoringConfig();
    mergeSiteConfig({ commonAppConfig: { TINYMCE_LICENSE_KEY: 'key-1' } });
    expect(getAuthoringConfig().TINYMCE_LICENSE_KEY).toBe('key-1');
    setSiteConfig({ ...getSiteConfig(), commonAppConfig: { TINYMCE_LICENSE_KEY: 'key-2' } });
    expect(getAuthoringConfig().TINYMCE_LICENSE_KEY).toBe('key-2');
  });

  it('sees a change of the registered default config right away', () => {
    mergeSiteConfig({ apps: [{ appId, defaultConfig: { ...appDefaultConfig, ENABLE_OPEN_MANAGED_TEAM_TYPE: true } }] });
    // Not registered yet. The site config has changed, but what `getAppConfig()` reads has not.
    expect(getAuthoringConfig().ENABLE_OPEN_MANAGED_TEAM_TYPE).toBe(false);
    addAppConfigs();
    expect(getAuthoringConfig().ENABLE_OPEN_MANAGED_TEAM_TYPE).toBe(true);
  });

  it('replaces the default LIBRARY_UNSUPPORTED_BLOCKS whole, with a string or with an array', () => {
    mergeSiteConfig({ apps: [{ appId, defaultConfig: appDefaultConfig }] });
    addAppConfigs();
    mergeAppConfig(appId, { LIBRARY_UNSUPPORTED_BLOCKS: null });
    expect(getAuthoringConfig().LIBRARY_UNSUPPORTED_BLOCKS).toEqual(defaultConfig.LIBRARY_UNSUPPORTED_BLOCKS);
    mergeAppConfig(appId, { LIBRARY_UNSUPPORTED_BLOCKS: 'conditional' });
    expect(getAuthoringConfig().LIBRARY_UNSUPPORTED_BLOCKS).toEqual(['conditional']);
    mergeAppConfig(appId, { LIBRARY_UNSUPPORTED_BLOCKS: ['itembank'] });
    expect(getAuthoringConfig().LIBRARY_UNSUPPORTED_BLOCKS).toEqual(['itembank']);
  });
});

describe('useAuthoringConfig', () => {
  afterEach(() => {
    mergeAppConfig(appId, { ENABLE_ACCESSIBILITY_PAGE: null });
  });

  it('normalizes the current app config, and follows its changes', () => {
    mergeAppConfig(appId, { ENABLE_ACCESSIBILITY_PAGE: 'true' });
    const { result, unmount } = renderHook(() => useAuthoringConfig(), {
      wrapper: ({ children }) => <CurrentAppProvider appId={appId}>{children}</CurrentAppProvider>,
    });
    expect(result.current.ENABLE_ACCESSIBILITY_PAGE).toBe(true);

    act(() => mergeAppConfig(appId, { ENABLE_ACCESSIBILITY_PAGE: 'false' }));
    expect(result.current.ENABLE_ACCESSIBILITY_PAGE).toBe(false);
    unmount();
  });
});

describe('defaultConfig', () => {
  it('has exactly the keys of AuthoringConfig', () => {
    expect(defaultConfigKeysMatch).toBe(true);
    // Every key has a value: `null` where there is no default, never `undefined`.
    expect(Object.entries(defaults).filter(([, value]) => value === undefined)).toEqual([]);
  });

  it('is what the app registers, but for the array defaults, which an operator could not shorten', () => {
    const { LIBRARY_UNSUPPORTED_BLOCKS, ...rest } = defaultConfig;
    expect(appDefaultConfig).toEqual(rest);
  });

  it('lists the keys docs/config.md lists, in its order', () => {
    const doc = readFileSync(path.join(__dirname, '..', 'docs', 'config.md'), 'utf8');
    const documentedKeys = [...doc.matchAll(/^\|\s*`([A-Z_]+)`\s*\|/gm)].map(([, key]) => key);

    expect(documentedKeys.length).toBeGreaterThan(0);
    expect(Object.keys(defaultConfig)).toEqual(documentedKeys);
  });
});
