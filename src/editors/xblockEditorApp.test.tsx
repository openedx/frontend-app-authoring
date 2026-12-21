import type { ComponentType } from 'react';
import { WidgetOperationTypes } from '@openedx/frontend-base';

import type { XBlockEditorSlotProps } from '@src/slots/XBlockEditorSlot/types';
import { fireEvent, initializeMocks, render, screen, within } from '@src/testUtils';

import { xblockEditorApp } from './xblockEditorApp';

// A stand-in for the editor that lists the props it gets. It is defined here, so there is no module to import up front.
const Probe = (props: XBlockEditorSlotProps) => (
  <p>
    {Object.entries(props).sort(([a], [b]) => a.localeCompare(b)).map(([key, value]) => (
      `${key}=${typeof value === 'function' ? 'function' : JSON.stringify(value)}`
    )).join(' ')}
  </p>
);

const makeApp = (needsExistingBlock?: boolean) => {
  const load = jest.fn(() => Promise.resolve({ default: Probe }));
  const app = xblockEditorApp({
    appId: 'org.example.app.dragAndDropEditor',
    widgetId: 'org.example.widget.dragAndDropEditor',
    blockType: 'drag-and-drop-v2',
    needsExistingBlock,
    load,
  });
  return { app, load };
};

describe('xblockEditorApp', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('adds the widget to the editor slot, with the block type\'s role', () => {
    const { app } = makeApp();

    expect(app.appId).toBe('org.example.app.dragAndDropEditor');
    expect(app.slots).toEqual([{
      slotId: 'org.openedx.frontend.slot.authoring.xblockEditor.v1',
      id: 'org.example.widget.dragAndDropEditor',
      role: 'org.openedx.frontend.role.authoring.xblockEditor.drag-and-drop-v2',
      op: WidgetOperationTypes.APPEND,
      component: expect.any(Function),
    }]);
    expect(app.provides).toBeUndefined();
  });

  it('says in the widget\'s options when the block must exist before the editor opens', () => {
    expect(makeApp(true).app.slots).toEqual([
      expect.objectContaining({ id: 'org.example.widget.dragAndDropEditor', op: WidgetOperationTypes.APPEND }),
      {
        slotId: 'org.openedx.frontend.slot.authoring.xblockEditor.v1',
        op: WidgetOperationTypes.OPTIONS,
        relatedId: 'org.example.widget.dragAndDropEditor',
        options: { needsExistingBlock: true },
      },
    ]);
    expect(makeApp(false).app.slots).toEqual([
      expect.objectContaining({ id: 'org.example.widget.dragAndDropEditor', op: WidgetOperationTypes.APPEND }),
    ]);
  });

  it('loads the editor when it shows, and hands it all the slot\'s props', async () => {
    const { app, load } = makeApp();
    const [{ component: Widget }] = app.slots as { component: ComponentType<XBlockEditorSlotProps>; }[];
    expect(load).not.toHaveBeenCalled();

    render(
      <Widget
        blockType="drag-and-drop-v2"
        blockId="block-v1:Org+TS100+24+type@drag-and-drop-v2+block@1"
        learningContextId="course-v1:Org+TS100+24"
        onCancel={jest.fn()}
        onSave={jest.fn()}
        extraProps={{ hint: 'yes' }}
      />,
    );

    expect(
      await screen.findByText([
        'blockId="block-v1:Org+TS100+24+type@drag-and-drop-v2+block@1"',
        'blockType="drag-and-drop-v2"',
        'extraProps={"hint":"yes"}',
        'learningContextId="course-v1:Org+TS100+24"',
        'onCancel=function',
        'onSave=function',
      ].join(' ')),
    ).toBeInTheDocument();
    expect(load).toHaveBeenCalledTimes(1);
  });
});

describe('xblockEditorApp, while the editor\'s code loads', () => {
  beforeEach(() => {
    initializeMocks();
  });

  const renderLoading = (modal?: boolean) => {
    const onCancel = jest.fn();
    const app = xblockEditorApp({
      appId: 'org.example.app.dragAndDropEditor',
      widgetId: 'org.example.widget.dragAndDropEditor',
      blockType: 'drag-and-drop-v2',
      modal,
      // Never loads.
      load: () => new Promise(() => {}),
    });
    const [{ component: Widget }] = app.slots as { component: ComponentType<XBlockEditorSlotProps>; }[];
    render(
      <Widget
        blockType="drag-and-drop-v2"
        blockId="block-v1:Org+TS100+24+type@drag-and-drop-v2+block@1"
        learningContextId="course-v1:Org+TS100+24"
        onCancel={onCancel}
        onSave={jest.fn()}
        extraProps={{}}
      />,
    );
    return { onCancel };
  };

  it('holds the editor\'s place with a modal, so the page under it cannot be used', async () => {
    const { onCancel } = renderLoading();

    const dialog = await screen.findByRole('dialog', { name: 'Editor Dialog' });
    expect(within(dialog).getByText('Loading...')).toBeInTheDocument();

    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('shows only a spinner for an editor that is not a modal of its own', async () => {
    renderLoading(false);

    expect(await screen.findByText('Loading...')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
