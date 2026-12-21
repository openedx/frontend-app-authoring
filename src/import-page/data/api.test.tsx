import { getSiteConfig, mergeSiteConfig } from '@openedx/frontend-base';

import { initializeMocks } from '@src/testUtils';
import {
  getImportStatus,
  getImportStatusApiUrl,
  postImportCourseApiUrl,
  startCourseImporting,
} from './api';

let axiosMock;
const courseId = 'course-123';

describe('API Functions', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should fetch status on start importing', async () => {
    // @ts-ignore
    const file = new File(['(⌐□_□)'], 'download.tar.gz', { size: 20 });
    const data = { importStatus: 1 };
    axiosMock.onPost(postImportCourseApiUrl(courseId)).reply(200, data);

    const result = await startCourseImporting(courseId, file, {}, jest.fn());
    expect(axiosMock.history.post[0].url).toEqual(postImportCourseApiUrl(courseId));
    expect(result).toEqual(data);
  });

  it('should fetch on get import status', async () => {
    const data = { importStatus: 2 };
    const fileName = 'testFileName.test';
    const queryUrl = new URL(`import_status/${courseId}/${fileName}`, getSiteConfig().cmsBaseUrl).href;
    axiosMock.onGet(queryUrl).reply(200, data);

    const result = await getImportStatus(courseId, fileName);

    expect(axiosMock.history.get[0].url).toEqual(queryUrl);
    expect(result).toEqual(data);
  });

  it.each([
    ['https://studio.example.com', 'https://studio.example.com'],
    ['https://studio.example.com/', 'https://studio.example.com'],
    ['https://example.com/studio', 'https://example.com/studio'],
    ['https://example.com/studio/', 'https://example.com/studio'],
  ])('builds the endpoints from a cmsBaseUrl of %s', (cmsBaseUrl, expected) => {
    mergeSiteConfig({ cmsBaseUrl });
    expect(postImportCourseApiUrl('course-v1:a+b+c')).toBe(`${expected}/import/course-v1:a+b+c`);
    expect(getImportStatusApiUrl('course-v1:a+b+c', 'f.tar.gz')).toBe(
      `${expected}/import_status/course-v1:a+b+c/f.tar.gz`,
    );
  });
});
