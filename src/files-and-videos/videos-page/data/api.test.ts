import 'file-saver';
import MockAdapter from 'axios-mock-adapter';
import {
  initializeMockApp,
  getAuthenticatedHttpClient,
  getHttpClient,
  getSiteConfig,
  mergeSiteConfig,
} from '@openedx/frontend-base';

import { makeTestUser } from '@src/testUtils';

import {
  getDownload,
  getVideosUrl,
  getVideoUsagePaths,
  getCourseVideosApiUrl,
  getApiBaseUrl,
  uploadVideo,
  sendVideoUploadStatus,
} from './api';

jest.mock('file-saver');

let axiosMock: MockAdapter;
let axiosUnauthenticatedMock: MockAdapter;

describe('api.js', () => {
  beforeEach(() => {
    initializeMockApp({ authenticatedUser: makeTestUser({ administrator: true }) });
    axiosMock = new MockAdapter(getAuthenticatedHttpClient());
    axiosUnauthenticatedMock = new MockAdapter(getHttpClient());
  });

  describe('URLs built on cmsBaseUrl', () => {
    const { cmsBaseUrl: testCmsBaseUrl } = getSiteConfig();
    const courseId = 'course-v1:a+b+c';

    afterEach(() => {
      mergeSiteConfig({ cmsBaseUrl: testCmsBaseUrl });
    });

    it.each([
      ['https://example.com', 'https://example.com'],
      ['https://example.com/', 'https://example.com'],
      ['https://example.com/studio', 'https://example.com/studio'],
      ['https://example.com/studio/', 'https://example.com/studio'],
    ])('keep a path and drop a trailing slash in a cmsBaseUrl of %s', (cmsBaseUrl, expected) => {
      mergeSiteConfig({ cmsBaseUrl });
      expect(getApiBaseUrl()).toBe(expected);
      expect(getVideosUrl(courseId)).toBe(`${expected}/api/contentstore/v1/videos/${courseId}`);
      expect(getCourseVideosApiUrl(courseId)).toBe(`${expected}/videos/${courseId}`);
    });
  });
  describe('getDownload', () => {
    describe('selectedRows length is undefined or less than zero', () => {
      it('should return with no files selected error if selectedRows is empty', async () => {
        const expected = ['No files were selected to download.'];
        const actual = await getDownload([], 'courseId');
        expect(actual).toEqual(expected);
      });
      it('should return with no files selected error if selectedRows is null', async () => {
        const expected = ['No files were selected to download.'];
        const actual = await getDownload(null, 'courseId');
        expect(actual).toEqual(expected);
      });
    });
    describe('selectedRows length is greater than one', () => {
      beforeEach(() => {
        axiosMock.onPut(`${getVideosUrl('SoMEiD')}/download`).reply(200, null);
      });
      it('should not throw error when blob returns null', async () => {
        const expected = [];
        const actual = await getDownload([
          { original: { displayName: 'test1', downloadLink: 'test1.com' } },
          { original: { displayName: 'test2', id: '2', downloadLink: 'test2.com' } },
        ], 'SoMEiD');
        expect(actual).toEqual(expected);
      });
      it('should return error if row does not contain .original attribute', async () => {
        const expected = ['Cannot find download file for video.'];
        const actual = await getDownload([
          { asset: { displayName: 'test1', id: '1' } },
          { original: { displayName: 'test2', id: '2', downloadLink: 'test1.com' } },
        ], 'SoMEiD');
        expect(actual).toEqual(expected);
      });
    });
    describe('selectedRows length equals one', () => {
      it('should return error if original does not contain .downloadLink attribute', async () => {
        const expected = ['Cannot find download file for test2.'];
        const actual = await getDownload([
          { original: { displayName: 'test2', id: '2' } },
        ], 'SoMEiD');
        expect(actual).toEqual(expected);
      });
      it('should return error if row does not contain .original ancestor', async () => {
        const expected = ['Failed to download video.'];
        const actual = await getDownload([
          { asset: { displayName: 'test1', id: '1', download_link: 'test1.com' } },
        ], 'SoMEiD');
        expect(actual).toEqual(expected);
      });
    });
  });
  describe('getVideoUsagePaths', () => {
    it('returns where the video is used', async () => {
      const courseId = 'random-course-id';
      axiosMock.onGet(`${getVideosUrl(courseId)}/test1/usage`)
        .reply(200, { usage_locations: [{ display_location: 'unit', url: '/unit' }] });
      const actual = await getVideoUsagePaths({ courseId, videoId: 'test1' });
      expect(actual).toEqual({ usageLocations: [{ displayLocation: 'unit', url: '/unit' }] });
    });
  });

  describe('uploadVideo', () => {
    it('PUTs to the provided URL', async () => {
      const mockUrl = 'mock.com';
      const mockFile = new File(['video'], 'test.mp4', { type: 'video/mp4' });
      const expectedResult = 'Something';
      axiosUnauthenticatedMock.onPut(mockUrl).reply(200, expectedResult);
      const { data: actual } = await uploadVideo(mockUrl, mockFile);
      expect(actual).toEqual(expectedResult);
      expect(axiosUnauthenticatedMock.history.put[0].headers).toEqual(expect.objectContaining({
        'Content-Disposition': 'attachment; filename="test.mp4"',
        'Content-Type': 'video/mp4',
      }));
    });
  });
  describe('sendVideoUploadStatus', () => {
    it('Posts to the correct url', async () => {
      const mockCourseId = 'wiZard101';
      const mockEdxVideoId = 'wIzOz.mp3';
      const mockStatus = 'Im mElTinG';
      const mockMessage = 'DinG DOng The WiCked WiTCH isDead';
      const expectedResult = 'Something';
      axiosMock.onPost(`${getCourseVideosApiUrl(mockCourseId)}`)
        .reply(200, expectedResult);
      const actual = await sendVideoUploadStatus(
        mockCourseId,
        mockEdxVideoId,
        mockMessage,
        mockStatus,
      );
      expect(actual.data).toEqual(expectedResult);
      jest.clearAllMocks();
    });
  });
});
