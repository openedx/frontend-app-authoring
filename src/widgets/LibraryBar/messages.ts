import { defineMessages } from '@openedx/frontend-base';

// The menu labels and items keep the legacy Studio header's IDs, which translations use. The course bar has the same
// menu labels, under the same IDs.
const messages = defineMessages({
  label: {
    id: 'authoring.libraryBar.label',
    defaultMessage: 'Library',
    description: 'Accessible name of the bar under the Studio header that shows the current library and its menus.',
  },
  'header.links.settings': {
    id: 'header.links.settings',
    defaultMessage: 'Settings',
    description: 'Label for Settings menu trigger',
  },
  'header.links.tools': {
    id: 'header.links.content.tools',
    defaultMessage: 'Tools',
    description: 'Label for Tools menu trigger',
  },
  'header.links.lib.import': {
    id: 'header.links.lib.import',
    defaultMessage: 'Import',
    description: 'Link to Course Import page in library',
  },
  'header.links.exportLibrary': {
    id: 'header.links.exportLibrary',
    defaultMessage: 'Back up to local archive',
    description: 'Link to Studio Library Backup page',
  },
  'header.menu.teamAccess': {
    id: 'header.links.teamAccess',
    defaultMessage: 'Library Team',
    description: 'Menu item to open team access popup',
  },
});

export default messages;
