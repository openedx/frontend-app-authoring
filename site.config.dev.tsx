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
  // Pages of other apps, where the local Tutor stack's frontend site serves them: the Admin Console, which Authoring
  // links to; the learning app; the dashboard, which the shell's dev home page links to; and the profile, account and
  // logout pages, which the shell's header links to.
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
