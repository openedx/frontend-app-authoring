import { defineMessages } from '@openedx/frontend-base';

const messages = defineMessages({
  helpToggle: {
    id: 'authoring.studioFooter.help.toggle',
    defaultMessage: 'Looking for help with Studio?',
    description: 'Label of the button at the top of the site footer, on Studio pages, that reveals the Studio help links.',
  },
  educatorsDocs: {
    id: 'authoring.studioFooter.help.educatorsDocs',
    defaultMessage: 'Open edX Educators Docs',
    description: 'Link in the Studio footer\'s help panel to the "build a course" quickstart of the Open edX documentation for educators.',
  },
  demoCourse: {
    id: 'authoring.studioFooter.help.demoCourse',
    defaultMessage: 'Open edX Demo Course',
    description: 'Link in the Studio footer\'s help panel to the Open edX demo course on the Open edX training site.',
  },
  contactUs: {
    id: 'authoring.studioFooter.help.contactUs',
    defaultMessage: 'Contact us',
    description: 'Link in the Studio footer\'s help panel that writes an email to the site\'s support address.',
  },
  accessibilityRequest: {
    id: 'authoring.studioFooter.accessibilityRequest',
    defaultMessage: 'Accessibility Accommodation Request',
    description: 'Link in the Studio footer to the Studio page where course creators request an accessibility accommodation.',
  },
  // A copy of the course outline's message, ID and all, so that its translations carry over.
  lms: {
    id: 'course-authoring.course-outline.page-alert.lms',
    defaultMessage: 'LMS',
    description: 'LMS base redirection url',
  },
});

export default messages;
