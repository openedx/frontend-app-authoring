import { defineMessages } from '@openedx/frontend-base';

// The names of the sidebar's built-in pages. Apart from the pages' other messages, which load with the pages, since
// every site loads these with `app.tsx`.
const messages = defineMessages({
  sidebarButtonHelp: {
    id: 'course-authoring.course-outline.sidebar.sidebar-button-help',
    defaultMessage: 'Help',
    description: 'Button label for the help sidebar',
  },
  sidebarButtonAdd: {
    id: 'course-authoring.course-outline.sidebar.sidebar-button-add',
    defaultMessage: 'Add',
    description: 'Button text for add button in sidebar',
  },
  sidebarButtonInfo: {
    id: 'course-authoring.course-outline.sidebar.sidebar-button-info',
    defaultMessage: 'Info',
    description: 'Button label for the info sidebar',
  },
  sidebarButtonAlign: {
    id: 'course-authoring.course-outline.sidebar.sidebar-button-align',
    defaultMessage: 'Align',
    description: 'Alt text for the align button in the outline sidebar',
  },
});

export default messages;
