import { defineMessages } from '@openedx/frontend-base';

// The names of the sidebar's built-in pages. Every site loads these with `app.tsx`, so they are kept apart from the
// pages' other messages, which load with the pages.
const messages = defineMessages({
  sidebarButtonInfo: {
    id: 'course-authoring.unit-page.sidebar.info.sidebar-button-info',
    defaultMessage: 'Info',
    description: 'Label of the button for the Info sidebar',
  },
  sidebarButtonAlign: {
    id: 'course-authoring.unit-page.sidebar.info.sidebar-button-align',
    defaultMessage: 'Align',
    description: 'Label of the button for the Align sidebar',
  },
  sidebarButtonAdd: {
    id: 'course-authoring.unit-page.sidebar.add.sidebar-button-add',
    defaultMessage: 'Add',
    description: 'Label of the button for the Add sidebar',
  },
});

export default messages;
