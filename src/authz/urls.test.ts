import { mergeAppConfig } from '@openedx/frontend-base';

import { appId } from '@src/constants';
import { getAdminConsoleScopeUrl, getAdminConsoleUrl, isAdminConsoleEnabled } from './urls';

describe('admin console URLs', () => {
  it('builds the links from ADMIN_CONSOLE_URL', () => {
    // FB-TODO(authz): resolve the adminConsole route role instead of ADMIN_CONSOLE_URL
    mergeAppConfig(appId, { ADMIN_CONSOLE_URL: 'http://admin-console.example.com' });

    expect(isAdminConsoleEnabled()).toBe(true);
    expect(getAdminConsoleUrl()).toBe('http://admin-console.example.com/authz');
    expect(getAdminConsoleScopeUrl('course-v1:a+b+c')).toBe(
      'http://admin-console.example.com/authz?scope=course-v1%3Aa%2Bb%2Bc',
    );
  });

  it('has no links without ADMIN_CONSOLE_URL', () => {
    expect(isAdminConsoleEnabled()).toBe(false);
    expect(getAdminConsoleUrl()).toBeNull();
    expect(getAdminConsoleScopeUrl('course-v1:a+b+c')).toBeNull();
  });
});
