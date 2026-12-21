import { getSiteConfig, getUrlByRouteRole, mergeSiteConfig, setSiteConfig } from '@openedx/frontend-base';

import { appId, authoringRole } from './constants';
import {
  getAuthoringBrowserPath,
  getAuthoringPath,
  getAuthoringRootPath,
  getUnitPagePath,
} from './paths';

// The real one, counted.
jest.mock('@openedx/frontend-base', () => {
  const actual = jest.requireActual('@openedx/frontend-base');
  return { ...actual, getUrlByRouteRole: jest.fn(actual.getUrlByRouteRole) };
});

describe('paths', () => {
  const originalSiteConfig = getSiteConfig();

  /** A site whose only app mounts Authoring's root route at `path`. Without `path`, no route carries the role. */
  const mountAt = (path?: string) => {
    setSiteConfig({
      ...originalSiteConfig,
      apps: [{ appId, routes: path === undefined ? [] : [{ path, handle: { roles: [authoringRole] } }] }],
    });
  };

  afterEach(() => {
    setSiteConfig(originalSiteConfig);
  });

  describe('getAuthoringRootPath', () => {
    it('is /authoring when no route carries the authoring role', () => {
      mountAt();
      expect(getAuthoringRootPath()).toBe('/authoring');
    });

    it('follows the route that carries the role', () => {
      mountAt('authoring');
      expect(getAuthoringRootPath()).toBe('/authoring');
      mountAt('studio');
      expect(getAuthoringRootPath()).toBe('/studio');
      mountAt('studio/');
      expect(getAuthoringRootPath()).toBe('/studio');
    });

    it('is / when the site mounts Authoring at its root', () => {
      mountAt('/');
      expect(getAuthoringRootPath()).toBe('/');
      mountAt('');
      expect(getAuthoringRootPath()).toBe('/');
    });

    it('walks the route trees once for as long as the site config stays the same', () => {
      mountAt('studio');
      jest.mocked(getUrlByRouteRole).mockClear();
      expect(getAuthoringRootPath()).toBe('/studio');
      expect(getAuthoringPath('/home')).toBe('/studio/home');
      expect(getAuthoringPath('/course/x')).toBe('/studio/course/x');
      expect(getUrlByRouteRole).toHaveBeenCalledTimes(1);
    });

    it('follows a change of the routes merged into the site config, right away', () => {
      mountAt('studio');
      expect(getAuthoringRootPath()).toBe('/studio');
      mergeSiteConfig({ apps: [{ appId, routes: [{ path: 'authoring', handle: { roles: [authoringRole] } }] }] });
      expect(getAuthoringRootPath()).toBe('/authoring');
      mergeSiteConfig({ apps: [{ appId, routes: [{ path: 'library-studio', handle: { roles: [authoringRole] } }] }] });
      expect(getAuthoringRootPath()).toBe('/library-studio');
      mergeSiteConfig({ apps: [{ appId, routes: [] }], externalRoutes: [{ role: authoringRole, url: '/elsewhere/' }] });
      expect(getAuthoringRootPath()).toBe('/elsewhere');
    });
  });

  describe('getAuthoringPath under /authoring', () => {
    beforeEach(() => mountAt('authoring'));

    it('puts a path under the root, with or without a leading slash', () => {
      expect(getAuthoringPath('/course/course-v1:a+b+c')).toBe('/authoring/course/course-v1:a+b+c');
      expect(getAuthoringPath('home')).toBe('/authoring/home');
      expect(getAuthoringPath('/library/lib:a:b?sa=x#top')).toBe('/authoring/library/lib:a:b?sa=x#top');
    });

    it('gives the root itself for the root', () => {
      expect(getAuthoringPath('/')).toBe('/authoring');
      expect(getAuthoringPath('')).toBe('/authoring');
      expect(getAuthoringPath('/?a=b')).toBe('/authoring?a=b');
    });

    it('can be applied more than once', () => {
      expect(getAuthoringPath('/authoring')).toBe('/authoring');
      expect(getAuthoringPath('/authoring/home')).toBe('/authoring/home');
      expect(getAuthoringPath('/authoring?a=b')).toBe('/authoring?a=b');
      expect(getAuthoringPath(getAuthoringPath('/course/x'))).toBe('/authoring/course/x');
    });

    it('does not take a path that only starts like the root path for one under it', () => {
      expect(getAuthoringPath('/authoringfoo')).toBe('/authoring/authoringfoo');
    });

    it('leaves full URLs alone', () => {
      expect(getAuthoringPath('http://localhost:18010/course/x')).toBe('http://localhost:18010/course/x');
      expect(getAuthoringPath('//cdn.example.com/x')).toBe('//cdn.example.com/x');
      expect(getAuthoringPath('mailto:someone@example.com')).toBe('mailto:someone@example.com');
    });
  });

  describe('getAuthoringPath under /', () => {
    beforeEach(() => mountAt('/'));

    it('leaves an absolute path as it is', () => {
      expect(getAuthoringPath('/course/course-v1:a+b+c')).toBe('/course/course-v1:a+b+c');
      expect(getAuthoringPath('/library/lib:a:b?sa=x')).toBe('/library/lib:a:b?sa=x');
      expect(getAuthoringPath(getAuthoringPath('/home'))).toBe('/home');
    });

    it('makes a path without a leading slash absolute', () => {
      expect(getAuthoringPath('home')).toBe('/home');
    });

    it('gives / for the root', () => {
      expect(getAuthoringPath('/')).toBe('/');
      expect(getAuthoringPath('')).toBe('/');
      expect(getAuthoringPath('?a=b')).toBe('/?a=b');
    });
  });

  describe('getAuthoringPath elsewhere', () => {
    it('follows the root route where the site mounts it', () => {
      mountAt('studio');
      expect(getAuthoringPath('/home')).toBe('/studio/home');
      expect(getAuthoringPath('/studio/home')).toBe('/studio/home');
    });
  });

  describe('getAuthoringBrowserPath', () => {
    const withBasename = (basename: string) => {
      setSiteConfig({ ...getSiteConfig(), basename });
    };

    it('puts the router basename before the router path', () => {
      mountAt('authoring');
      withBasename('/site/');
      expect(getAuthoringBrowserPath('/course/x/editor/video/y?a=b')).toBe(
        '/site/authoring/course/x/editor/video/y?a=b',
      );
      withBasename('/site');
      expect(getAuthoringBrowserPath('/home')).toBe('/site/authoring/home');
    });

    it('is the router path when there is no basename', () => {
      mountAt('authoring');
      withBasename('/');
      expect(getAuthoringBrowserPath('/home')).toBe('/authoring/home');
      withBasename('');
      expect(getAuthoringBrowserPath('/home')).toBe('/authoring/home');
      mountAt('/');
      expect(getAuthoringBrowserPath('/home')).toBe('/home');
    });

    it('leaves full URLs alone', () => {
      mountAt('authoring');
      withBasename('/site');
      expect(getAuthoringBrowserPath('http://localhost:18010/course/x')).toBe('http://localhost:18010/course/x');
    });
  });

  describe('getUnitPagePath', () => {
    const courseId = 'course-v1:a+b+c';
    const unitKey = 'block-v1:a+b+c+type@vertical+block@unit1';
    const blockKey = 'block-v1:a+b+c+type@html+block@html1';

    beforeEach(() => mountAt('authoring'));

    it('gives the unit page for a legacy unit path, with or without a trailing slash', () => {
      expect(getUnitPagePath(courseId, `/container/${unitKey}`)).toBe(
        `/authoring/course/${courseId}/container/${unitKey}`,
      );
      expect(getUnitPagePath(courseId, `/container/${unitKey}/`)).toBe(
        `/authoring/course/${courseId}/container/${unitKey}`,
      );
    });

    it('keeps a hash', () => {
      expect(getUnitPagePath(courseId, `/container/${unitKey}#${blockKey}`)).toBe(
        `/authoring/course/${courseId}/container/${unitKey}#${blockKey}`,
      );
      expect(getUnitPagePath(courseId, `/container/${unitKey}/#${blockKey}`)).toBe(
        `/authoring/course/${courseId}/container/${unitKey}#${blockKey}`,
      );
    });

    it('follows the root route where the site mounts it', () => {
      mountAt('studio');
      expect(getUnitPagePath(courseId, `/container/${unitKey}`)).toBe(
        `/studio/course/${courseId}/container/${unitKey}`,
      );
    });

    it.each([
      '/some/other/page',
      `/container/${unitKey}/more`,
      `/container/${unitKey}?a=b`,
      '/container/',
      `container/${unitKey}`,
      `https://studio.example.com/container/${unitKey}`,
      '',
    ])('is undefined for anything but a legacy unit path: %s', (url) => {
      expect(getUnitPagePath(courseId, url)).toBeUndefined();
    });

    it('is undefined without a course', () => {
      expect(getUnitPagePath(undefined, `/container/${unitKey}`)).toBeUndefined();
      expect(getUnitPagePath('', `/container/${unitKey}`)).toBeUndefined();
    });
  });
});
