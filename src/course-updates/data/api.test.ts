import { mergeSiteConfig } from '@openedx/frontend-base';

import { initializeMocks } from '@src/testUtils';

import { getCourseHandoutApiUrl, getCourseUpdatesApiUrl, updateCourseUpdatesApiUrl } from './api';

describe('course updates API URLs', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it.each([
    ['https://studio.example.com', 'https://studio.example.com'],
    ['https://studio.example.com/', 'https://studio.example.com'],
    ['https://example.com/studio', 'https://example.com/studio'],
  ])('builds the endpoints from a cmsBaseUrl of %s', (cmsBaseUrl, expected) => {
    mergeSiteConfig({ cmsBaseUrl });
    expect(getCourseUpdatesApiUrl('course-v1:a+b+c')).toBe(`${expected}/course_info_update/course-v1:a+b+c/`);
    expect(updateCourseUpdatesApiUrl('course-v1:a+b+c', 1)).toBe(`${expected}/course_info_update/course-v1:a+b+c/1`);
    expect(getCourseHandoutApiUrl('course-v1:a+b+c')).toBe(
      `${expected}/xblock/block-v1:a+b+c+type@course_info+block@handouts`,
    );
  });
});
