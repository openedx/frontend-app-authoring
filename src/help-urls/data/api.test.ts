import { mergeSiteConfig } from '@openedx/frontend-base';

import { getHelpUrlsApiUrl } from './api';

describe('getHelpUrlsApiUrl', () => {
  it.each([
    ['https://studio.example.com', 'https://studio.example.com/api/contentstore/v1/help_urls'],
    ['https://studio.example.com/', 'https://studio.example.com/api/contentstore/v1/help_urls'],
    ['https://example.com/studio', 'https://example.com/studio/api/contentstore/v1/help_urls'],
    ['https://example.com/studio/', 'https://example.com/studio/api/contentstore/v1/help_urls'],
  ])('builds the endpoint from a cmsBaseUrl of %s', (cmsBaseUrl, expected) => {
    mergeSiteConfig({ cmsBaseUrl });
    expect(getHelpUrlsApiUrl()).toBe(expected);
  });
});
