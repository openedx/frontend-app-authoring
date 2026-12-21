import { type SlotOperation, WidgetOperationTypes } from '@openedx/frontend-base';

import { initializeMocks, render, screen } from '@src/testUtils';

import outlineSidebarApp, {
  outlineSidebarAddPageWidgetId,
  outlineSidebarAlignPageWidgetId,
  outlineSidebarAppId,
  outlineSidebarHelpPageWidgetId,
  outlineSidebarInfoPageWidgetId,
} from './app';

// The pages' code, which the app loads lazily: each stands in for its page, and shows the props it gets.
jest.mock('./sidebarPages', () => {
  const page = (name: string) => (props: { courseName?: string; }) => <p>{name} page of {props.courseName}</p>;
  return {
    InfoSidebar: page('Info'),
    AddSidebar: page('Add'),
    OutlineAlignSidebar: page('Align'),
    OutlineHelpSidebar: page('Help'),
  };
});

const slotId = 'org.openedx.frontend.slot.authoring.outlineSidebar.v1';
const pageNames = ['Info', 'Add', 'Align', 'Help'];
const operations = outlineSidebarApp.slots as (SlotOperation & {
  id?: string;
  relatedId?: string;
  component?: React.ComponentType<{ courseName: string; }>;
  options?: { pageKey?: string; title?: { id: string; }; };
})[];

describe('the outline sidebar app', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('adds the built-in pages to the outline sidebar slot, in order, each with its button', () => {
    expect(outlineSidebarApp.appId).toBe(outlineSidebarAppId);
    expect(operations.map(({ slotId: id, op, id: widgetId, relatedId }) => [id, op, widgetId ?? relatedId])).toEqual([
      [slotId, WidgetOperationTypes.APPEND, outlineSidebarInfoPageWidgetId],
      [slotId, WidgetOperationTypes.OPTIONS, outlineSidebarInfoPageWidgetId],
      [slotId, WidgetOperationTypes.APPEND, outlineSidebarAddPageWidgetId],
      [slotId, WidgetOperationTypes.OPTIONS, outlineSidebarAddPageWidgetId],
      [slotId, WidgetOperationTypes.APPEND, outlineSidebarAlignPageWidgetId],
      [slotId, WidgetOperationTypes.OPTIONS, outlineSidebarAlignPageWidgetId],
      [slotId, WidgetOperationTypes.APPEND, outlineSidebarHelpPageWidgetId],
      [slotId, WidgetOperationTypes.OPTIONS, outlineSidebarHelpPageWidgetId],
    ]);
    expect(operations.filter(({ options }) => options).map(({ options }) => [options?.pageKey, options?.title?.id]))
      .toEqual([
        ['info', 'course-authoring.course-outline.sidebar.sidebar-button-info'],
        ['add', 'course-authoring.course-outline.sidebar.sidebar-button-add'],
        ['align', 'course-authoring.course-outline.sidebar.sidebar-button-align'],
        ['help', 'course-authoring.course-outline.sidebar.sidebar-button-help'],
      ]);
  });

  it.each(pageNames)('loads the %s page when it shows, with the slot\'s props', async (name) => {
    const Page = operations.filter(({ component }) => component)[pageNames.indexOf(name)].component!;

    render(<Page courseName="Demo course" />);

    expect(await screen.findByText(`${name} page of Demo course`)).toBeInTheDocument();
  });
});
