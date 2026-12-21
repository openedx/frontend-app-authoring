import { WidgetOperationTypes } from '@openedx/frontend-base';

import { initializeMocks, render, screen } from '@src/testUtils';
// The module the app loads lazily, loaded up front so the widget renders without waiting on it.
import './editor';
import type { XBlockEditorSlotProps } from '@src/slots/XBlockEditorSlot/types';

import app, { gamesEditorAppId, gamesEditorWidgetId } from './app';

// The editor stands in for itself, and shows the props it gets.
jest.mock('./editor', () => ({
  __esModule: true,
  default: (props: object) => <p>Games editor: {Object.keys(props).sort().join(', ')}</p>,
}));

describe('the Games editor app', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('adds its widget to the editor slot, for `games` blocks, needing the block to exist', () => {
    expect(app.appId).toBe(gamesEditorAppId);
    expect(gamesEditorAppId).toBe('org.openedx.frontend.app.authoring.gamesEditor');
    expect(gamesEditorWidgetId).toBe('org.openedx.frontend.widget.authoring.gamesEditor.v1');
    expect(app.slots).toEqual([
      expect.objectContaining({
        slotId: 'org.openedx.frontend.slot.authoring.xblockEditor.v1',
        id: gamesEditorWidgetId,
        role: 'org.openedx.frontend.role.authoring.xblockEditor.games',
        op: WidgetOperationTypes.APPEND,
      }),
      {
        slotId: 'org.openedx.frontend.slot.authoring.xblockEditor.v1',
        op: WidgetOperationTypes.OPTIONS,
        relatedId: gamesEditorWidgetId,
        options: { needsExistingBlock: true },
      },
    ]);
    expect(app.provides).toBeUndefined();
  });

  it('loads the editor when it shows, with the slot\'s props', async () => {
    const [{ component: Widget }] = app.slots as { component: React.ComponentType<XBlockEditorSlotProps>; }[];

    render(
      <Widget
        blockType="games"
        blockId=""
        learningContextId="course-v1:Org+TS100+24"
        onCancel={jest.fn()}
        onSave={jest.fn()}
        extraProps={{}}
      />,
    );

    expect(await screen.findByText('Games editor: blockId, blockType, extraProps, learningContextId, onCancel, onSave'))
      .toBeInTheDocument();
  });
});
