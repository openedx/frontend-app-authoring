import { getSiteConfig, mergeSiteConfig, setSiteConfig, SiteConfig } from '@openedx/frontend-base';

import {
  getCmsBaseUrl,
  getCmsUrl,
  getLmsBaseUrl,
  isFullUrl,
} from './urls';

describe('urls', () => {
  /** A site config with no value for `key`, which its type does not allow. */
  const unset = (key: 'cmsBaseUrl' | 'lmsBaseUrl') => {
    setSiteConfig({ ...getSiteConfig(), [key]: undefined } as unknown as SiteConfig);
  };

  describe('getCmsBaseUrl', () => {
    it.each([
      ['https://studio.example.com', 'https://studio.example.com'],
      ['https://studio.example.com/', 'https://studio.example.com'],
      ['https://studio.example.com//', 'https://studio.example.com'],
      ['https://example.com/studio', 'https://example.com/studio'],
      ['https://example.com/studio/', 'https://example.com/studio'],
    ])('drops the trailing slash and keeps the path of %s', (cmsBaseUrl, expected) => {
      mergeSiteConfig({ cmsBaseUrl });
      expect(getCmsBaseUrl()).toBe(expected);
    });

    it('is empty when there is none', () => {
      unset('cmsBaseUrl');
      expect(getCmsBaseUrl()).toBe('');
    });
  });

  describe('getLmsBaseUrl', () => {
    it.each([
      ['https://lms.example.com', 'https://lms.example.com'],
      ['https://lms.example.com/', 'https://lms.example.com'],
      ['https://example.com/lms', 'https://example.com/lms'],
      ['https://example.com/lms/', 'https://example.com/lms'],
    ])('drops the trailing slash and keeps the path of %s', (lmsBaseUrl, expected) => {
      mergeSiteConfig({ lmsBaseUrl });
      expect(getLmsBaseUrl()).toBe(expected);
    });

    it('is empty when there is none', () => {
      unset('lmsBaseUrl');
      expect(getLmsBaseUrl()).toBe('');
    });
  });

  describe('getCmsUrl', () => {
    const asset = 'asset-v1:a+b+c+type@thumbnail+block@x.jpg';

    it.each([
      ['https://studio.example.com', `https://studio.example.com/${asset}`],
      ['https://studio.example.com/', `https://studio.example.com/${asset}`],
      ['https://example.com/studio', `https://example.com/studio/${asset}`],
      ['https://example.com/studio/', `https://example.com/studio/${asset}`],
    ])('builds a URL from a cmsBaseUrl of %s', (cmsBaseUrl, expected) => {
      mergeSiteConfig({ cmsBaseUrl });
      expect(getCmsUrl(`/${asset}`)).toBe(expected);
    });

    it('takes a path with or without a leading slash', () => {
      mergeSiteConfig({ cmsBaseUrl: 'https://example.com/studio/' });
      expect(getCmsUrl('/export_output/course-v1:a+b+c')).toBe(
        'https://example.com/studio/export_output/course-v1:a+b+c',
      );
      expect(getCmsUrl('api/x/?count_implicit')).toBe('https://example.com/studio/api/x/?count_implicit');
    });

    it('builds a root-relative path when there is no cmsBaseUrl', () => {
      unset('cmsBaseUrl');
      expect(getCmsUrl('/container/x')).toBe('/container/x');
      expect(getCmsUrl('container/x')).toBe('/container/x');
    });

    it.each([
      'https://storage.example.com/exports/course.tar.gz',
      '//storage.example.com/exports/course.tar.gz',
      'mailto:someone@example.com',
    ])('leaves a full URL as it is: %s', (url) => {
      mergeSiteConfig({ cmsBaseUrl: 'https://studio.example.com' });
      expect(getCmsUrl(url)).toBe(url);
    });
  });

  describe('isFullUrl', () => {
    it.each([
      ['https://example.com/x', true],
      ['//example.com/x', true],
      ['mailto:someone@example.com', true],
      ['/course/course-v1:a+b+c', false],
      ['course/x', false],
      ['', false],
    ])('%s: %s', (url, expected) => {
      expect(isFullUrl(url)).toBe(expected);
    });
  });
});
