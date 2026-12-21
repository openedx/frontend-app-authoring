import { type SlotOperation, WidgetOperationTypes } from '@openedx/frontend-base';

import { initializeMocks, render, screen } from '@src/testUtils';

import unitSidebarApp, {
  unitSidebarAddPageWidgetId,
  unitSidebarAlignPageWidgetId,
  unitSidebarAppId,
  unitSidebarInfoPageWidgetId,
} from './app';

// The pages' code, which the app loads lazily: each stands in for its page, and shows the props it gets.
jest.mock('./sidebarPages', () => {
  const page = (name: string) => (props: { unitTitle?: string; }) => <p>{name} page of {props.unitTitle}</p>;
  return { InfoSidebar: page('Info'), AddSidebar: page('Add'), UnitAlignSidebar: page('Align') };
});

const slotId = 'org.openedx.frontend.slot.authoring.unitSidebar.v1';
const pageNames = ['Info', 'Add', 'Align'];
const operations = unitSidebarApp.slots as (SlotOperation & {
  id?: string;
  relatedId?: string;
  component?: React.ComponentType<{ unitTitle: string; }>;
  options?: { pageKey?: string; title?: { id: string; }; };
})[];

describe('the unit sidebar app', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('adds the built-in pages to the unit sidebar slot, in order, each with its button', () => {
    expect(unitSidebarApp.appId).toBe(unitSidebarAppId);
    expect(operations.map(({ slotId: id, op, id: widgetId, relatedId }) => [id, op, widgetId ?? relatedId])).toEqual([
      [slotId, WidgetOperationTypes.APPEND, unitSidebarInfoPageWidgetId],
      [slotId, WidgetOperationTypes.OPTIONS, unitSidebarInfoPageWidgetId],
      [slotId, WidgetOperationTypes.APPEND, unitSidebarAddPageWidgetId],
      [slotId, WidgetOperationTypes.OPTIONS, unitSidebarAddPageWidgetId],
      [slotId, WidgetOperationTypes.APPEND, unitSidebarAlignPageWidgetId],
      [slotId, WidgetOperationTypes.OPTIONS, unitSidebarAlignPageWidgetId],
    ]);
    expect(operations.filter(({ options }) => options).map(({ options }) => [options?.pageKey, options?.title?.id]))
      .toEqual([
        ['info', 'course-authoring.unit-page.sidebar.info.sidebar-button-info'],
        ['add', 'course-authoring.unit-page.sidebar.add.sidebar-button-add'],
        ['align', 'course-authoring.unit-page.sidebar.info.sidebar-button-align'],
      ]);
  });

  it.each(pageNames)('loads the %s page when it shows, with the slot\'s props', async (name) => {
    const Page = operations.filter(({ component }) => component)[pageNames.indexOf(name)].component!;

    render(<Page unitTitle="Unit 1" />);

    expect(await screen.findByText(`${name} page of Unit 1`)).toBeInTheDocument();
  });
});
