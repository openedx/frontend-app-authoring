import { mergeSiteConfig } from '@openedx/frontend-base';

import { initializeMocks } from '@src/testUtils';
import {
  CourseBestPracticesRequest,
  CourseLaunchRequest,
  getCourseBestPractices,
  getCourseBestPracticesApiUrl,
  getCourseLaunch,
  getCourseLaunchApiUrl,
} from './api';

let axiosMock;

describe('course checklist data API', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  describe('getCourseBestPractices', () => {
    it('should fetch course best practices', async () => {
      const params: CourseBestPracticesRequest = {
        courseId: 'course-v1:edX+DemoX+Demo_Course',
        excludeGraded: true,
        all: true,
      };
      const url = getCourseBestPracticesApiUrl(params);
      axiosMock.onGet(url).reply(200, { is_self_paced: false });

      const result = await getCourseBestPractices(params);

      expect(axiosMock.history.get[0].url).toEqual(url);
      expect(result).toEqual({ isSelfPaced: false });
    });
  });

  describe('getCourseLaunch', () => {
    it('should fetch course launch validation', async () => {
      const params: CourseLaunchRequest = {
        courseId: 'course-v1:edX+DemoX+Demo_Course',
        gradedOnly: true,
        validateOras: true,
        all: true,
      };
      const url = getCourseLaunchApiUrl(params);
      axiosMock.onGet(url).reply(200, { is_self_paced: false });

      const result = await getCourseLaunch(params);

      expect(axiosMock.history.get[0].url).toEqual(url);
      expect(result).toEqual({ isSelfPaced: false });
    });
  });
});

describe('course checklist API URLs', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it.each([
    ['https://studio.example.com', 'https://studio.example.com/api/courses/v1/'],
    ['https://studio.example.com/', 'https://studio.example.com/api/courses/v1/'],
    ['https://example.com/studio', 'https://example.com/studio/api/courses/v1/'],
  ])('builds the endpoints from a cmsBaseUrl of %s', (cmsBaseUrl, expected) => {
    mergeSiteConfig({ cmsBaseUrl });
    expect(getCourseBestPracticesApiUrl({ courseId: 'course-v1:a+b+c' })).toBe(
      `${expected}quality/course-v1:a+b+c/?exclude_graded=true&all=true`,
    );
    expect(getCourseLaunchApiUrl({ courseId: 'course-v1:a+b+c' })).toBe(
      `${expected}validation/course-v1:a+b+c/?graded_only=true&validate_oras=true&all=true`,
    );
  });
});
