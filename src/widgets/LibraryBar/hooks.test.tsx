import { mergeAppConfig, mergeSiteConfig } from '@openedx/frontend-base';
import { renderHook } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import { adminConsoleRole, appId } from '@src/constants';
import { addTestApp } from '@src/testUtils';
import {
  useLibrarySettingsMenuItems,
  useLibraryToolsMenuItems,
} from './hooks';

jest.mock('@openedx/frontend-base', () => ({
  ...jest.requireActual('@openedx/frontend-base'),
  useIntl: () => ({
    formatMessage: jest.fn(message => message.defaultMessage),
  }),
}));

const createWrapper = (path = '/') => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
      },
    },
  });

  const wrapper = ({ children }: { children: ReactNode; }) => (
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={[path]}>{children}</MemoryRouter>
    </QueryClientProvider>
  );

  return wrapper;
};

describe('header utils', () => {
  describe('useLibrarySettingsMenuItems', () => {
    it('should contain team access url', () => {
      // The test site has no Admin Console: no app or external route provides its role.
      const items =
        renderHook(() => useLibrarySettingsMenuItems('library-123', false), { wrapper: createWrapper() }).result
          .current;
      expect(items).toContainEqual({ title: 'Library Team', href: '/?sa=manage-team' });
    });
    it('should keep the page the team access url opens the team modal on', () => {
      const items = renderHook(
        () => useLibrarySettingsMenuItems('library-123', false),
        { wrapper: createWrapper('/library/library-123/components?q=video#top') },
      ).result.current;
      expect(items).toEqual([{
        title: 'Library Team',
        href: '/library/library-123/components?q=video&sa=manage-team#top',
      }]);
    });
    it('should contain no team access url if readOnly is true and there is no admin console', () => {
      const items =
        renderHook(() => useLibrarySettingsMenuItems('library-123', true), { wrapper: createWrapper() }).result.current;
      expect(items).toEqual([]);
    });
    it('should contain admin console url if set', () => {
      mergeSiteConfig({ externalRoutes: [{ role: adminConsoleRole, url: 'http://admin-console.com/authz' }] });
      const items =
        renderHook(() => useLibrarySettingsMenuItems('library-123', false), { wrapper: createWrapper() }).result
          .current;
      expect(items).toContainEqual({
        title: 'Library Team',
        href: 'http://admin-console.com/authz?scope=library-123',
      });
    });
    it('should contain admin console url if set and readOnly is true', () => {
      mergeSiteConfig({ externalRoutes: [{ role: adminConsoleRole, url: 'http://admin-console.com/authz' }] });
      const items =
        renderHook(() => useLibrarySettingsMenuItems('library-123', true), { wrapper: createWrapper() }).result.current;
      expect(items).toContainEqual({
        title: 'Library Team',
        href: 'http://admin-console.com/authz?scope=library-123',
      });
    });
    it('should encode the library ID in the admin console url', () => {
      mergeSiteConfig({ externalRoutes: [{ role: adminConsoleRole, url: 'http://admin-console.com/authz' }] });
      const items =
        renderHook(() => useLibrarySettingsMenuItems('lib:OrgX:lib 1', false), { wrapper: createWrapper() }).result
          .current;
      expect(items).toEqual([{
        title: 'Library Team',
        href: `http://admin-console.com/authz?scope=${encodeURIComponent('lib:OrgX:lib 1')}`,
      }]);
    });
    it('should link to the admin console\'s path when it is an app of the site', () => {
      addTestApp({ routes: [{ path: '/admin-console/authz/*', handle: { roles: [adminConsoleRole] } }] });
      const items =
        renderHook(() => useLibrarySettingsMenuItems('library-123', true), { wrapper: createWrapper() }).result.current;
      expect(items).toEqual([{ title: 'Library Team', href: '/admin-console/authz?scope=library-123' }]);
    });
    it('should not take the admin console from ADMIN_CONSOLE_URL, which its role replaces', () => {
      mergeAppConfig(appId, { ADMIN_CONSOLE_URL: 'http://admin-console.com' });
      const items =
        renderHook(() => useLibrarySettingsMenuItems('library-123', false), { wrapper: createWrapper() }).result
          .current;
      expect(items).toEqual([{ title: 'Library Team', href: '/?sa=manage-team' }]);
    });
  });

  describe('useLibraryToolsMenuItems', () => {
    it('should contain backup and import url', () => {
      const items =
        renderHook(() => useLibraryToolsMenuItems('course-123'), { wrapper: createWrapper() }).result.current;
      expect(items).toContainEqual({
        href: '/library/course-123/backup',
        title: 'Back up to local archive',
      });
      expect(items).toContainEqual({ href: '/library/course-123/import', title: 'Import' });
    });
  });
});
