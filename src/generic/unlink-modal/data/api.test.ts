import { mergeSiteConfig } from '@openedx/frontend-base';

import { getDownstreamApiUrl } from './api';

describe('getDownstreamApiUrl', () => {
  const blockId = 'block-v1:a+b+c+type@html+block@1';

  it.each([
    ['https://studio.example.com', 'https://studio.example.com'],
    ['https://studio.example.com/', 'https://studio.example.com'],
    ['https://example.com/studio', 'https://example.com/studio'],
    ['https://example.com/studio/', 'https://example.com/studio'],
  ])('builds the endpoint from a cmsBaseUrl of %s', (cmsBaseUrl, expected) => {
    mergeSiteConfig({ cmsBaseUrl });
    expect(getDownstreamApiUrl(blockId)).toBe(`${expected}/api/contentstore/v2/downstreams/${blockId}`);
  });
});
