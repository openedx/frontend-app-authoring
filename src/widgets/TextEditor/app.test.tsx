import { WidgetOperationTypes } from '@openedx/frontend-base';

import { initializeMocks, render, screen } from '@src/testUtils';
// The module the app loads lazily, loaded up front so the widget renders without waiting on it.
import './editor';
import type { XBlockEditorSlotProps } from '@src/slots/XBlockEditorSlot/types';

import app, { textEditorAppId, textEditorWidgetId } from './app';

// The editor stands in for itself, and shows the props it gets.
jest.mock('./editor', () => ({
  __esModule: true,
  default: (props: object) => <p>Text editor: {Object.keys(props).sort().join(', ')}</p>,
}));

describe('the Text editor app', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('adds its widget to the editor slot, for `html` blocks', () => {
    expect(app.appId).toBe(textEditorAppId);
    expect(textEditorAppId).toBe('org.openedx.frontend.app.authoring.textEditor');
    expect(textEditorWidgetId).toBe('org.openedx.frontend.widget.authoring.textEditor.v1');
    expect(app.slots).toEqual([expect.objectContaining({
      slotId: 'org.openedx.frontend.slot.authoring.xblockEditor.v1',
      id: textEditorWidgetId,
      role: 'org.openedx.frontend.role.authoring.xblockEditor.html',
      op: WidgetOperationTypes.APPEND,
    })]);
    expect(app.provides).toBeUndefined();
  });

  it('loads the editor when it shows, with the slot\'s props', async () => {
    const [{ component: Widget }] = app.slots as { component: React.ComponentType<XBlockEditorSlotProps>; }[];

    render(
      <Widget
        blockType="html"
        blockId=""
        learningContextId="course-v1:Org+TS100+24"
        onCancel={jest.fn()}
        onSave={jest.fn()}
        extraProps={{}}
      />,
    );

    expect(await screen.findByText('Text editor: blockId, blockType, extraProps, learningContextId, onCancel, onSave'))
      .toBeInTheDocument();
  });
});
