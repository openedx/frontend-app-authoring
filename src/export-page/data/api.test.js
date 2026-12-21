import { getSiteConfig, mergeSiteConfig } from '@openedx/frontend-base';
import { initializeMocks } from '@src/testUtils';

import {
  getExportStatus,
  getExportStatusApiUrl,
  postExportCourseApiUrl,
  startCourseExporting,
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

  it('should fetch status on start exporting', async () => {
    const data = { exportStatus: 1 };
    axiosMock.onPost(postExportCourseApiUrl(courseId)).reply(200, data);

    const result = await startCourseExporting(courseId);

    expect(axiosMock.history.post[0].url).toEqual(postExportCourseApiUrl(courseId));
    expect(result).toEqual(data);
  });

  it('should fetch on get export status', async () => {
    const data = { exportStatus: 2 };
    const queryUrl = new URL(`export_status/${courseId}`, getSiteConfig().cmsBaseUrl).href;
    axiosMock.onGet(queryUrl).reply(200, data);

    const result = await getExportStatus(courseId);

    expect(axiosMock.history.get[0].url).toEqual(queryUrl);
    expect(result).toEqual(data);
  });

  it.each([
    ['https://studio.example.com', 'https://studio.example.com'],
    ['https://studio.example.com/', 'https://studio.example.com'],
    ['https://example.com/studio', 'https://example.com/studio'],
    ['https://example.com/studio/', 'https://example.com/studio'],
  ])('builds the endpoints and output URLs from a cmsBaseUrl of %s', (cmsBaseUrl, expected) => {
    mergeSiteConfig({ cmsBaseUrl });
    expect(postExportCourseApiUrl('course-v1:a+b+c')).toBe(`${expected}/export/course-v1:a+b+c`);
    expect(getExportStatusApiUrl('course-v1:a+b+c')).toBe(`${expected}/export_status/course-v1:a+b+c`);
  });
});
