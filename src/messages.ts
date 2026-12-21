import { defineMessages } from '@openedx/frontend-base';

const messages = defineMessages({
  pageTitle: {
    id: 'course-authoring.page.title',
    defaultMessage: 'Course Authoring | {siteName}',
    description: 'Document title for Authoring pages that do not set a title of their own.',
  },
  connectionError: {
    id: 'authoring.alert.error.connection',
    defaultMessage: 'We encountered a technical error when loading this page. This might be a temporary issue, so please try again in a few minutes. If the problem persists, please go to the {supportLink} for help.',
    description: 'Error message shown to users when there is a connectivity issue with the server.',
  },
  supportText: {
    id: 'authoring.alert.support.text',
    defaultMessage: 'Support Page',
  },
  unknownError: {
    id: 'authoring.alert.error.unknown',
    defaultMessage: 'Unknown error',
  },
});

export default messages;
