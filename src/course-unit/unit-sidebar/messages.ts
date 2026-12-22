import { defineMessages } from '@openedx/frontend-base';

// Why the sidebar's Add page can be disabled: the unit page says so, through `UnitSidebarSlotStateProvider`.
const messages = defineMessages({
  sidebarDisabledAddTooltip: {
    id: 'course-authoring.course-unit.sidebar.add.disabled.tooltip',
    defaultMessage: 'Cannot add content to components',
    description: 'Tooltip for the Add sidebar when is disabled.',
  },
});

export default messages;
