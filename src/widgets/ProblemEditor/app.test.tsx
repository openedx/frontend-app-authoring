import { WidgetOperationTypes } from '@openedx/frontend-base';

import { initializeMocks, render, screen } from '@src/testUtils';
// The module the app loads lazily, loaded up front so the widget renders without waiting on it.
import './editor';
import type { XBlockEditorSlotProps } from '@src/slots/XBlockEditorSlot/types';

import app, { problemEditorAppId, problemEditorWidgetId } from './app';

// The editor stands in for itself, and shows the props it gets.
jest.mock('./editor', () => ({
  __esModule: true,
  default: (props: object) => <p>Problem editor: {Object.keys(props).sort().join(', ')}</p>,
}));

describe('the Problem editor app', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('adds its widget to the editor slot, for `problem` blocks', () => {
    expect(app.appId).toBe(problemEditorAppId);
    expect(problemEditorAppId).toBe('org.openedx.frontend.app.authoring.problemEditor');
    expect(problemEditorWidgetId).toBe('org.openedx.frontend.widget.authoring.problemEditor.v1');
    expect(app.slots).toEqual([expect.objectContaining({
      slotId: 'org.openedx.frontend.slot.authoring.xblockEditor.v1',
      id: problemEditorWidgetId,
      role: 'org.openedx.frontend.role.authoring.xblockEditor.problem',
      op: WidgetOperationTypes.APPEND,
    })]);
    expect(app.provides).toBeUndefined();
  });

  it('loads the editor when it shows, with the slot\'s props', async () => {
    const [{ component: Widget }] = app.slots as { component: React.ComponentType<XBlockEditorSlotProps>; }[];

    render(
      <Widget
        blockType="problem"
        blockId=""
        learningContextId="course-v1:Org+TS100+24"
        onCancel={jest.fn()}
        onSave={jest.fn()}
        extraProps={{}}
      />,
    );

    expect(
      await screen.findByText('Problem editor: blockId, blockType, extraProps, learningContextId, onCancel, onSave'),
    ).toBeInTheDocument();
  });
});
