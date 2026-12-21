import { mergeSiteConfig } from '@openedx/frontend-base';

import { initializeMocks } from '@src/testUtils';

import { getCourseDetailsApiUrl } from './api';

describe('getCourseDetailsApiUrl', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it.each([
    ['https://studio.example.com', 'https://studio.example.com/api/contentstore/v3/course_details/course-v1:a+b+c/'],
    ['https://studio.example.com/', 'https://studio.example.com/api/contentstore/v3/course_details/course-v1:a+b+c/'],
    ['https://example.com/studio', 'https://example.com/studio/api/contentstore/v3/course_details/course-v1:a+b+c/'],
  ])('builds the endpoint from a cmsBaseUrl of %s', (cmsBaseUrl, expected) => {
    mergeSiteConfig({ cmsBaseUrl });
    expect(getCourseDetailsApiUrl('course-v1:a+b+c')).toBe(expected);
  });
});
