import { getSiteConfig, mergeSiteConfig } from '@openedx/frontend-base';
import { initializeMocks } from '@src/testUtils';
import { taxonomyListMock } from '../__mocks__';

import {
  apiUrls,
  getTaxonomyExportFile,
  getTaxonomyListData,
  getTaxonomy,
  deleteTaxonomy,
  getApiErrorMessage,
} from './api';

describe('taxonomy api calls', () => {
  describe('URLs built on cmsBaseUrl', () => {
    const { cmsBaseUrl: testCmsBaseUrl } = getSiteConfig();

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
      const taxonomies = `${expected}/api/content_tagging/v1/taxonomies`;
      expect(apiUrls.taxonomyList()).toBe(`${taxonomies}/?enabled=true`);
      expect(apiUrls.taxonomy(1)).toBe(`${taxonomies}/1/`);
      expect(apiUrls.taxonomyTemplate('csv')).toBe(`${taxonomies}/import/template.csv`);
    });
  });

  it.each([
    undefined,
    'All taxonomies',
    'Unassigned',
    'testOrg',
  ])('should get taxonomy list data for \'%s\' org filter', async (org) => {
    const { axiosMock } = initializeMocks();
    axiosMock.onGet(apiUrls.taxonomyList(org)).reply(200, taxonomyListMock);
    const result = await getTaxonomyListData(org);

    expect(axiosMock.history.get[0].url).toEqual(apiUrls.taxonomyList(org));
    expect(result).toEqual(taxonomyListMock);
  });

  it('should delete a taxonomy', async () => {
    const { axiosMock } = initializeMocks();
    const taxonomyId = 123;
    axiosMock.onDelete(apiUrls.taxonomy(taxonomyId)).reply(200);
    await deleteTaxonomy(taxonomyId);

    expect(axiosMock.history.delete[0].url).toEqual(apiUrls.taxonomy(taxonomyId));
  });

  it('should call get taxonomy', async () => {
    const { axiosMock } = initializeMocks();
    axiosMock.onGet(apiUrls.taxonomy(1)).reply(200);
    await getTaxonomy(1);

    expect(axiosMock.history.get[0].url).toEqual(apiUrls.taxonomy(1));
  });

  it('Export should set window.location.href correctly', () => {
    initializeMocks();
    const origLocation = window.location;
    // jsdom's `location` cannot be navigated: put a plain object in its place for this test.
    Object.defineProperty(window, 'location', { configurable: true, value: { href: '' } });

    try {
      const pk = 1;
      const format = 'json';
      getTaxonomyExportFile(pk, format);
      expect(window.location.href).toEqual(apiUrls.exportTaxonomy(pk, format));
    } finally {
      // Restore the location object of window:
      Object.defineProperty(window, 'location', { configurable: true, value: origLocation });
    }
  });

  describe('getApiErrorMessage', () => {
    it('returns first non-empty string when response data is an array', () => {
      const err = {
        response: {
          data: ['', 'Array error message', 'Another message'],
        },
      };

      expect(getApiErrorMessage(err)).toEqual('Array error message');
    });

    it('returns response data when it is a non-empty string', () => {
      const err = {
        response: {
          data: 'String error message',
        },
      };

      expect(getApiErrorMessage(err)).toEqual('String error message');
    });

    it('prefers object.error over detail and message fields', () => {
      const err = {
        response: {
          data: {
            error: 'Error field message',
            detail: 'Detail field message',
            message: 'Message field message',
          },
        },
      };

      expect(getApiErrorMessage(err)).toEqual('Error field message');
    });

    it('falls back to object.message then object.detail when needed', () => {
      const messageErr = {
        response: {
          data: {
            detail: 'Detail field message',
            message: 'Message field message',
          },
        },
      };
      const detailErr = {
        response: {
          data: {
            detail: 'Detail field message',
          },
        },
      };

      expect(getApiErrorMessage(messageErr)).toEqual('Message field message');
      expect(getApiErrorMessage(detailErr)).toEqual('Detail field message');
    });

    it('falls back to top-level error message when response data is unparseable', () => {
      const err = {
        message: 'Top level error message',
        response: {
          data: [null, {}, '   '],
        },
      };

      expect(getApiErrorMessage(err)).toEqual('Top level error message');
    });

    it('returns default message when no message is available', () => {
      const err = {
        response: {
          data: null,
        },
      };

      expect(getApiErrorMessage(err)).toEqual('Unknown error');
    });
  });
});
