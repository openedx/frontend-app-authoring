import { defineMessages } from '@openedx/frontend-base';

const messages = defineMessages({
  pageTitle: {
    id: 'course-authoring.pages-resources.page.title',
    defaultMessage: '{headingTitle} | {courseName} | {siteName}',
    description: 'Document title of the Pages & Resources page: the page name, the course name and the site name.',
  },
  heading: {
    id: 'course-authoring.pages-resources.heading',
    defaultMessage: 'Pages & Resources',
  },
  settings: {
    id: 'course-authoring.pages-resources.resources.settings.button',
    defaultMessage: 'settings',
  },
  viewLiveButton: {
    id: 'course-authoring.pages-resources.viewLive.button',
    defaultMessage: 'View live',
  },
  errorShowingConfiguration: {
    id: 'course-authoring.pages-resources.courseAppPlugin.errorMessage',
    defaultMessage: 'An error occurred when loading the configuration UI for that app.',
  },
  enabled: {
    id: 'course-authoring.badge.enabled',
    defaultMessage: 'Enabled',
  },
  contentPermissions: {
    id: 'course-authoring.pages-resources.content-permissions.heading',
    defaultMessage: 'Content permissions',
  },
});

export default messages;
