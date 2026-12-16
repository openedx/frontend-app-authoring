import '@testing-library/jest-dom';

import {
  addAppConfigs,
  getSiteConfig,
  initializeMockApp,
  mergeSiteConfig,
  setSiteConfig,
} from '@openedx/frontend-base';

import { defaultConfig } from './config';
import { appId } from './constants';

/* need to mock window for tinymce on import, as it is JSDOM incompatible */

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(), // Deprecated
    removeListener: jest.fn(), // Deprecated
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// Mock Intersection Observer which is unavailable in the context of a test.
global.IntersectionObserver = jest.fn(function mockIntersectionObserver() {
  this.observe = jest.fn();
  this.disconnect = jest.fn();
});

// Mock getComputedStyle which some Paragon components use to do size calculations.  In general
// These calculations don't matter for our test suite.
window.getComputedStyle = jest.fn(() => ({
  getPropertyValue: jest.fn(),
}));

class ResizeObserver {
  observe() {
    // do nothing
  }

  unobserve() {
    // do nothing
  }

  disconnect() {
    // do nothing
  }
}

window.ResizeObserver = ResizeObserver;

// TinyMCE's UI cannot initialize under JSDOM. Stub out its theme so that editor initialization never completes in
// tests (it will wait forever for the theme script to load). Tests that need editor content mock the relevant hooks.
jest.mock('tinymce/themes/silver', () => {});

/*
 * Site and app config.
 *
 * `initializeMockApp()` merges `site.config.test.tsx` (frontend-base's Jest config maps the `site.config` module to
 * it) and sets up the mock services. The app is then merged in by its ID, on top of the test site's entry for it, and
 * `addAppConfigs()` registers its config, so `getAppConfig(appId)` and `getAuthoringConfig()` return the test site's
 * values.
 *
 * The app is a stub with the real `defaultConfig` until `src/app.ts` exists. Switching to the real app is this one
 * line: `import authoringApp from './app';`. Mind the conventions: whatever the app imports (its slots, its default
 * widgets) loads here, before any test's `jest.mock()` can take effect, so it must stay light.
 */
const authoringApp = { appId, defaultConfig };

initializeMockApp();
mergeSiteConfig({ apps: [authoringApp] });
addAppConfigs();

/*
 * Every test starts from the config above: whatever a test (or the one before it) set with `mergeSiteConfig()`,
 * `mergeAppConfig()`, `setSiteConfig()`, `addTestApp()` or `addSlotOperations()` is undone here, before the test's own
 * `beforeEach` hooks run. `addAppConfigs()` puts back each app's registered config, which undoes `mergeAppConfig()`.
 *
 * So a test sets the config it needs in its body or in a `beforeEach`, and does not reset it afterwards. Config set
 * in a `beforeAll` or at module level is gone by the time the first test runs.
 */
const testSiteConfig = getSiteConfig();

beforeEach(() => {
  setSiteConfig(testSiteConfig);
  addAppConfigs();
});
