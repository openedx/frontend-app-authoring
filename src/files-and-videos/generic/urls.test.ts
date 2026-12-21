import { mergeSiteConfig } from '@openedx/frontend-base';
import { Link } from 'react-router-dom';

import { initializeMocks } from '@src/testUtils';

import { getUsageLinkProps } from './urls';

describe('files and videos URLs', () => {
  beforeEach(() => {
    initializeMocks();
  });

  describe('getUsageLinkProps', () => {
    const courseId = 'course-v1:a+b+c';
    const unitKey = 'block-v1:a+b+c+type@vertical+block@unit1';
    const blockKey = 'block-v1:a+b+c+type@html+block@html1';

    it('gives a router link to the unit page for a usage in a unit, keeping the block', () => {
      expect(getUsageLinkProps(courseId, `/container/${unitKey}#${blockKey}`)).toEqual({
        as: Link,
        to: `/course/${courseId}/container/${unitKey}#${blockKey}`,
      });
      expect(getUsageLinkProps(courseId, `/container/${unitKey}`)).toEqual({
        as: Link,
        to: `/course/${courseId}/container/${unitKey}`,
      });
    });

    it('links anything else against the CMS', () => {
      mergeSiteConfig({ cmsBaseUrl: 'https://example.com/studio/' });
      expect(getUsageLinkProps(courseId, '/some/other/page')).toEqual({
        destination: 'https://example.com/studio/some/other/page',
      });
    });

    it('links against the CMS without a course to link within', () => {
      mergeSiteConfig({ cmsBaseUrl: 'https://studio.example.com' });
      expect(getUsageLinkProps(undefined, `/container/${unitKey}#${blockKey}`)).toEqual({
        destination: `https://studio.example.com/container/${unitKey}#${blockKey}`,
      });
    });
  });
});
