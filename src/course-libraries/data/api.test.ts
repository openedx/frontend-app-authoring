import { mergeSiteConfig } from '@openedx/frontend-base';

import { initializeMocks } from '@src/testUtils';

import {
  courseLegacyLibraryContentBlocks,
  courseLegacyLibraryContentTaskStatus,
  getEntityLinksByDownstreamContextUrl,
  getEntityLinksSummaryByDownstreamContextUrl,
} from './api';

describe('course libraries API URLs', () => {
  const courseId = 'course-v1:a+b+c';

  beforeEach(() => {
    initializeMocks();
  });

  it.each([
    ['https://studio.example.com', 'https://studio.example.com'],
    ['https://studio.example.com/', 'https://studio.example.com'],
    ['https://example.com/studio', 'https://example.com/studio'],
    ['https://example.com/studio/', 'https://example.com/studio'],
  ])('builds the endpoints from a cmsBaseUrl of %s', (cmsBaseUrl, expected) => {
    mergeSiteConfig({ cmsBaseUrl });
    expect(getEntityLinksByDownstreamContextUrl()).toBe(`${expected}/api/contentstore/v2/downstreams/`);
    expect(getEntityLinksSummaryByDownstreamContextUrl(courseId)).toBe(
      `${expected}/api/contentstore/v2/downstreams/${courseId}/summary`,
    );
    expect(courseLegacyLibraryContentBlocks(courseId)).toBe(
      `${expected}/api/courses/v1/migrate_legacy_content_blocks/${courseId}/`,
    );
    expect(courseLegacyLibraryContentTaskStatus(courseId, 'task1')).toBe(
      `${expected}/api/courses/v1/migrate_legacy_content_blocks/${courseId}/task1/`,
    );
  });
});
