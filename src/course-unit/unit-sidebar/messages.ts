import { defineMessages } from '@openedx/frontend-base';

// Explains why the sidebar's Add page is disabled. `UnitSidebarSlotStateProvider` passes it to the sidebar.
const messages = defineMessages({
  sidebarDisabledAddTooltip: {
    id: 'course-authoring.course-unit.sidebar.add.disabled.tooltip',
    defaultMessage: 'Cannot add content to components',
    description: 'Tooltip for the Add sidebar when is disabled.',
  },
});

export default messages;
