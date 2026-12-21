import { mergeSiteConfig } from '@openedx/frontend-base';

import { initializeMocks } from '@src/testUtils';

import { getApiBaseUrl, getTabHandlerUrl } from './api';

describe('custom pages API URLs', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it.each([
    ['https://studio.example.com', 'https://studio.example.com'],
    ['https://studio.example.com/', 'https://studio.example.com'],
    ['https://example.com/studio', 'https://example.com/studio'],
  ])('builds the endpoints from a cmsBaseUrl of %s', (cmsBaseUrl, expected) => {
    mergeSiteConfig({ cmsBaseUrl });
    expect(getApiBaseUrl()).toBe(expected);
    expect(getTabHandlerUrl('course-v1:a+b+c')).toBe(`${expected}/api/contentstore/v0/tabs/course-v1:a+b+c`);
  });
});
