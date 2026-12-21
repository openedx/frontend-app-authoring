import { WidgetOperationTypes } from '@openedx/frontend-base';

import EditorPage from '@src/editors/EditorPage';
import { xblockEditorSlotId } from '@src/slots/XBlockEditorSlot/slotId';
import { addXBlockEditorApps } from '@src/slots/XBlockEditorSlot/testUtils';
import { addSlotOperations, initializeMocks, render, screen } from '@src/testUtils';
// The text editor app loads this module lazily. Import it up front, so the test can be sure it does not show.
import './editor';

import { textEditorWidgetId } from '.';

jest.mock('./editor', () => ({
  __esModule: true,
  default: () => <p>Text editor</p>,
}));
// The default content shows the block in an iframe.
jest.mock('@src/library-authoring/LibraryBlock', () => ({
  LibraryBlock: ({ usageKey }: { usageKey: string; }) => <p>Block iframe for {usageKey}</p>,
}));

const courseId = 'course-v1:Test+101+2025';
const usageId = 'block-v1:Test+101+2025+type@html+block@abc';

describe('a site that removes the Text editor', () => {
  beforeEach(() => {
    initializeMocks();
    addXBlockEditorApps();
    addSlotOperations([{ slotId: xblockEditorSlotId, op: WidgetOperationTypes.REMOVE, relatedId: textEditorWidgetId }]);
  });

  // Rendered as on the standalone editor page, which passes no callbacks. Any block type without an editor here gets
  // the same default content.
  it('gets the slot\'s default content on the standalone editor page', async () => {
    render(<EditorPage courseId={courseId} blockType="html" blockId={usageId} />);

    expect(await screen.findByText(`Block iframe for ${usageId}`)).toBeInTheDocument();
    expect(screen.queryByText('Text editor')).not.toBeInTheDocument();
  });
});
