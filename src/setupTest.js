import '@testing-library/jest-dom';

import {
  addAppConfigs,
  getSiteConfig,
  initializeMockApp,
  mergeSiteConfig,
  setSiteConfig,
} from '@openedx/frontend-base';

import { appDefaultConfig } from './config';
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
 * it) and sets up the mock services. The app is then merged in by its ID, on top of the test site's entry for it.
 * `addAppConfigs()` registers its config, so `getAppConfig(appId)` and `getAuthoringConfig()` return the test site's
 * values.
 *
 * The app in tests is the test site's own entry, plus the real default config as the app registers it. That entry has
 * its own config, and its root route at `/`, which keeps in-app paths unprefixed (see `site.config.test.tsx`).
 *
 * It is not the real app from `src/app.ts`, for two reasons. Its routes would put the root at `/authoring`. And its
 * imports (its slots, its default widgets) would load here, before any test's `jest.mock()` can take effect. A test
 * of the real route tree puts the real app in the site config itself: see `src/routes.test.tsx`.
 *
 * Merging an app replaces its `routes` with the incoming ones, so the test site's entry is spread in, not left out.
 */
initializeMockApp();
const testSiteApp = getSiteConfig().apps.find((app) => app.appId === appId);
mergeSiteConfig({ apps: [{ ...testSiteApp, defaultConfig: appDefaultConfig }] });
addAppConfigs();

/*
 * Every test starts from the config above. Whatever was set earlier with `mergeSiteConfig()`, `mergeAppConfig()`,
 * `setSiteConfig()`, `addTestApp()` or `addSlotOperations()` is undone here, before the test's own `beforeEach` hooks
 * run. `addAppConfigs()` puts back each app's registered config, which undoes `mergeAppConfig()`.
 *
 * So a test sets the config it needs in its body or in a `beforeEach`, and does not reset it afterwards. Config set
 * in a `beforeAll` or at module level is gone by the time the first test runs.
 */
const testSiteConfig = getSiteConfig();

beforeEach(() => {
  setSiteConfig(testSiteConfig);
  addAppConfigs();
});
