import MockAdapter from 'axios-mock-adapter';
import {
  getAuthenticatedHttpClient,
  getSiteConfig,
  initializeMockApp,
  mergeSiteConfig,
} from '@openedx/frontend-base';

import { makeTestUser } from '@src/testUtils';

import { getAuthzApiUrl, validateUserPermissions } from './api';

describe('authz API URLs built on cmsBaseUrl', () => {
  const { cmsBaseUrl: testCmsBaseUrl } = getSiteConfig();
  let axiosMock: MockAdapter;

  beforeEach(() => {
    initializeMockApp({ authenticatedUser: makeTestUser() });
    axiosMock = new MockAdapter(getAuthenticatedHttpClient());
  });

  afterEach(() => {
    mergeSiteConfig({ cmsBaseUrl: testCmsBaseUrl });
  });

  it.each([
    ['https://example.com', 'https://example.com'],
    ['https://example.com/', 'https://example.com'],
    ['https://example.com/studio', 'https://example.com/studio'],
    ['https://example.com/studio/', 'https://example.com/studio'],
  ])('keep a path and drop a trailing slash in a cmsBaseUrl of %s', async (cmsBaseUrl, expected) => {
    mergeSiteConfig({ cmsBaseUrl });
    const validateUrl = `${expected}/api/authz/v1/permissions/validate/me`;
    axiosMock.onPost(validateUrl).reply(200, [{ action: 'a.read', scope: 'lib:o:l', allowed: true }]);

    expect(getAuthzApiUrl('v1/permissions/validate/me')).toBe(validateUrl);
    expect(await validateUserPermissions({ canRead: { action: 'a.read', scope: 'lib:o:l' } })).toEqual({
      canRead: true,
    });
    expect(axiosMock.history.post[0].url).toBe(validateUrl);
  });
});
