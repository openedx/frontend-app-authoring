import {
  addAppConfigs,
  AppConfig,
  getSiteConfig,
  mergeAppConfig,
  providesChromelessRolesId,
  setSiteConfig,
} from '@openedx/frontend-base';

import { authoringApp } from './index';
import { defaultConfig, getAuthoringConfig, normalizeAuthoringConfig } from './config';
import { appId, authoringEditorRole, authoringEmbedRole, authoringRole } from './constants';
import { providesStudioRolesId } from './provides';
import routes from './routes';
import slots from './slots';

describe('authoringApp', () => {
  it('has the Authoring app ID', () => {
    expect(authoringApp.appId).toBe('org.openedx.frontend.app.authoring');
  });

  it('gives every config key Authoring reads its default', () => {
    expect(normalizeAuthoringConfig(authoringApp.defaultConfig ?? {})).toEqual(defaultConfig);
  });

  it('renders the editor and embed routes without the site chrome, and every route in the Studio chrome', () => {
    expect(authoringApp.provides).toEqual({
      [providesChromelessRolesId]: [authoringEditorRole, authoringEmbedRole],
      [providesStudioRolesId]: [authoringRole],
    });
  });

  it('declares its routes and slot operations', () => {
    expect(authoringApp.routes).toBe(routes);
    expect(authoringApp.slots).toBe(slots);
  });

  it('mounts at /authoring, with the authoring role', () => {
    const [main] = authoringApp.routes ?? [];
    expect(authoringApp.routes).toHaveLength(1);
    expect(main.path).toBe('authoring');
    expect(main.handle?.roles).toEqual([authoringRole]);
  });

  it('wraps nothing around the other apps of the site', () => {
    expect(authoringApp.providers).toBeUndefined();
  });
});

/*
 * These tests go through frontend-base's own config functions. They merge an operator's config over the app's
 * registered defaults with lodash `merge`, which merges arrays index by index.
 */
describe('the default config of the app, under the config of an operator', () => {
  /** A site with the real app's default config, and `config` as the operator's config for the app. */
  const registerApp = (config: AppConfig = {}, commonAppConfig: AppConfig = {}) => {
    setSiteConfig({
      ...getSiteConfig(),
      commonAppConfig,
      apps: [{ appId, defaultConfig: authoringApp.defaultConfig, config }],
    });
    addAppConfigs();
  };

  const operatorValues: [unknown, string[]][] = [
    [['conditional'], ['conditional']],
    [[], []],
    ['conditional', ['conditional']],
    ['', []],
  ];

  it('gives LIBRARY_UNSUPPORTED_BLOCKS its default when no operator sets it', () => {
    registerApp();
    expect(getAuthoringConfig().LIBRARY_UNSUPPORTED_BLOCKS).toEqual(defaultConfig.LIBRARY_UNSUPPORTED_BLOCKS);
  });

  it.each(operatorValues)('lets the app config replace LIBRARY_UNSUPPORTED_BLOCKS with %p', (value, expected) => {
    registerApp({ LIBRARY_UNSUPPORTED_BLOCKS: value });
    expect(getAuthoringConfig().LIBRARY_UNSUPPORTED_BLOCKS).toEqual(expected);
  });

  it.each(operatorValues)('lets commonAppConfig replace LIBRARY_UNSUPPORTED_BLOCKS with %p', (value, expected) => {
    registerApp({}, { LIBRARY_UNSUPPORTED_BLOCKS: value });
    expect(getAuthoringConfig().LIBRARY_UNSUPPORTED_BLOCKS).toEqual(expected);
  });

  it.each(operatorValues)('lets runtime config replace LIBRARY_UNSUPPORTED_BLOCKS with %p', (value, expected) => {
    registerApp();
    mergeAppConfig(appId, { LIBRARY_UNSUPPORTED_BLOCKS: value });
    expect(getAuthoringConfig().LIBRARY_UNSUPPORTED_BLOCKS).toEqual(expected);
  });
});
