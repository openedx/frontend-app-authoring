import MockAdapter from 'axios-mock-adapter';
import { initializeMockApp, getAuthenticatedHttpClient, mergeSiteConfig } from '@openedx/frontend-base';

import { contentTagsCountMock } from '@src/generic/__mocks__';
import {
  createOrRerunCourse,
  getApiBaseUrl,
  getClipboardUrl,
  getOrganizations,
  getOrganizationsUrl,
  getCreateOrRerunCourseUrl,
  getCourseRerunUrl,
  getCourseRerun,
  getTagsCount,
  getTagsCountApiUrl,
} from './api';

let axiosMock;

describe('generic api calls', () => {
  beforeEach(() => {
    initializeMockApp({
      authenticatedUser: {
        userId: 3,
        username: 'abc123',
        administrator: true,
        roles: [],
      },
    });
    axiosMock = new MockAdapter(getAuthenticatedHttpClient());
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should get organizations', async () => {
    const organizationsData = ['edX', 'org'];
    const queryUrl = new URL('organizations', getApiBaseUrl()).href;
    axiosMock.onGet(queryUrl).reply(200, organizationsData);
    const result = await getOrganizations();

    expect(axiosMock.history.get[0].url).toEqual(queryUrl);
    expect(result).toEqual(organizationsData);
  });

  it('should get course rerun', async () => {
    const courseId = 'course-mock-id';
    const courseRerunData = {
      allowUnicodeCourseId: false,
      courseCreatorStatus: 'granted',
      displayName: 'Demonstration Course',
      number: 'DemoX',
      org: 'edX',
      run: 'Demo_Course',
    };
    axiosMock.onGet(getCourseRerunUrl(courseId)).reply(200, courseRerunData);
    const result = await getCourseRerun(courseId);

    expect(axiosMock.history.get[0].url).toEqual(getCourseRerunUrl(courseId));
    expect(result).toEqual(courseRerunData);
  });

  it('should post create or rerun course', async () => {
    const courseRerunData = {
      allowUnicodeCourseId: false,
      courseCreatorStatus: 'granted',
      displayName: 'Demonstration Course',
      number: 'DemoX',
      org: 'edX',
      run: 'Demo_Course',
    };
    axiosMock.onPost(getCreateOrRerunCourseUrl()).reply(200, courseRerunData);
    const result = await createOrRerunCourse(courseRerunData);

    expect(axiosMock.history.post[0].url).toEqual(getCreateOrRerunCourseUrl());
    expect(result).toEqual(courseRerunData);
  });

  it('should get tags count', async () => {
    const pattern = 'this,is,a,pattern';
    const contentId = 'block-v1:SampleTaxonomyOrg1+STC1+2023_1+type@vertical+block@aaf8b8eb86b54281aeeab12499d2cb06';
    axiosMock.onGet().reply(200, contentTagsCountMock);
    const result = await getTagsCount(pattern);
    expect(axiosMock.history.get[0].url).toEqual(getTagsCountApiUrl(pattern));
    expect(result).toEqual(contentTagsCountMock);
    expect(contentTagsCountMock[contentId]).toEqual(15);
  });

  it('should throw an error if no pattern is provided', async () => {
    const pattern = undefined;
    await expect(getTagsCount(pattern)).rejects.toThrow('contentPattern is required');
    expect(axiosMock.history.get.length).toEqual(0);
  });
});

describe('generic api URLs', () => {
  it.each([
    ['https://studio.example.com', 'https://studio.example.com'],
    ['https://studio.example.com/', 'https://studio.example.com'],
    ['https://example.com/studio', 'https://example.com/studio'],
    ['https://example.com/studio/', 'https://example.com/studio'],
  ])('builds the CMS URLs from a cmsBaseUrl of %s', (cmsBaseUrl, expected) => {
    mergeSiteConfig({ cmsBaseUrl });
    expect(getApiBaseUrl()).toBe(expected);
    expect(getCreateOrRerunCourseUrl()).toBe(`${expected}/course/`);
    expect(getCourseRerunUrl('course-v1:a+b+c')).toBe(`${expected}/api/contentstore/v1/course_rerun/course-v1:a+b+c`);
    expect(getOrganizationsUrl()).toBe(`${expected}/organizations`);
    expect(getClipboardUrl()).toBe(`${expected}/api/content-staging/v1/clipboard/`);
    expect(getTagsCountApiUrl('block-v1:a+b+c*')).toBe(
      `${expected}/api/content_tagging/v1/object_tag_counts/block-v1:a+b+c*/?count_implicit`,
    );
  });
});
