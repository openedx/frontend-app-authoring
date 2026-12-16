import { EnvironmentTypes, SiteConfig, footerApp, headerApp, shellApp } from '@openedx/frontend-base';

import { authoringApp } from './src';

import '@openedx/frontend-base/shell/style';

const siteConfig: SiteConfig = {
  siteId: 'authoring-dev',
  siteName: 'Authoring Dev',
  baseUrl: 'http://apps.local.openedx.io:2001',
  lmsBaseUrl: 'http://local.openedx.io:8000',
  cmsBaseUrl: 'http://studio.local.openedx.io:8001',
  loginUrl: 'http://local.openedx.io:8000/login',
  logoutUrl: 'http://local.openedx.io:8000/logout',

  environment: EnvironmentTypes.DEVELOPMENT,
  apps: [
    shellApp,
    headerApp,
    footerApp,
    authoringApp,
  ],
  // The other apps Authoring links to, where the local Tutor stack's frontend site serves them.
  externalRoutes: [
    {
      role: 'org.openedx.frontend.role.learning',
      url: 'http://apps.local.openedx.io:8080/learning',
    },
    {
      role: 'org.openedx.frontend.role.adminConsole',
      url: 'http://apps.local.openedx.io:8080/admin-console/authz',
    },
    {
      role: 'org.openedx.frontend.role.dashboard',
      url: 'http://apps.local.openedx.io:8080/learner-dashboard',
    },
    {
      role: 'org.openedx.frontend.role.profile',
      url: 'http://apps.local.openedx.io:8080/profile',
    },
    {
      role: 'org.openedx.frontend.role.account',
      url: 'http://apps.local.openedx.io:8080/account',
    },
    {
      role: 'org.openedx.frontend.role.logout',
      url: 'http://local.openedx.io:8000/logout',
    },
  ],

  accessTokenCookieName: 'edx-jwt-cookie-header-payload',
};

export default siteConfig;
