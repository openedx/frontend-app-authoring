import { mergeAppConfig, mergeSiteConfig } from '@openedx/frontend-base';

import { adminConsoleRole, appId } from '@src/constants';
import { addTestApp } from '@src/testUtils';
import { getAdminConsoleScopeUrl } from './adminConsole';

describe('getAdminConsoleScopeUrl', () => {
  it('is the Admin Console\'s URL, with the scope, when an external route provides its role', () => {
    mergeSiteConfig({ externalRoutes: [{ role: adminConsoleRole, url: 'http://admin-console.example.com/authz' }] });
    expect(getAdminConsoleScopeUrl('course-v1:a+b+c')).toBe(
      'http://admin-console.example.com/authz?scope=course-v1%3Aa%2Bb%2Bc',
    );
  });

  it('is a path in the site, with the scope, when the Admin Console is one of its apps', () => {
    addTestApp({ routes: [{ path: '/admin-console/authz/*', handle: { roles: [adminConsoleRole] } }] });
    expect(getAdminConsoleScopeUrl('lib:OrgX:lib1')).toBe('/admin-console/authz?scope=lib%3AOrgX%3Alib1');
  });

  it('is null when nothing provides the role', () => {
    expect(getAdminConsoleScopeUrl('course-v1:a+b+c')).toBeNull();
  });

  it('does not take the Admin Console from ADMIN_CONSOLE_URL, which its role replaces', () => {
    mergeAppConfig(appId, { ADMIN_CONSOLE_URL: 'http://admin-console.example.com' });
    expect(getAdminConsoleScopeUrl('course-v1:a+b+c')).toBeNull();
  });
});
