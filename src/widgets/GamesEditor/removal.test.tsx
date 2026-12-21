import { act, renderHook } from '@testing-library/react';
import { WidgetOperationTypes } from '@openedx/frontend-base';

import { messageTypes } from '@src/course-unit/constants';
import { useMessageHandlers } from '@src/course-unit/xblock-container-iframe/hooks';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import EditorPage from '@src/editors/EditorPage';
import { xblockEditorSlotId } from '@src/slots/XBlockEditorSlot/slotId';
import { addXBlockEditorApps } from '@src/slots/XBlockEditorSlot/testUtils';
import {
  addSlotOperations,
  initializeMocks,
  makeWrapper,
  render,
  screen,
} from '@src/testUtils';
// The games app loads this module lazily. Import it up front, so the test can be sure it does not show.
import './editor';

import { gamesEditorWidgetId } from '.';

jest.mock('./editor', () => ({
  __esModule: true,
  default: () => <p>Games editor</p>,
}));
// The default content shows the block's own editor in an iframe.
jest.mock('@src/library-authoring/LibraryBlock', () => ({
  LibraryBlock: ({ usageKey }: { usageKey: string; }) => <p>Block editor iframe for {usageKey}</p>,
}));

const courseId = 'course-v1:Test+101+2025';
const usageId = 'block-v1:Test+101+2025+type@games+block@abc';

// The site config line from the XBlock Editor slot's README. It is all a site needs to remove the editor.
const removeGamesEditor = () => {
  addSlotOperations([{ slotId: xblockEditorSlotId, op: WidgetOperationTypes.REMOVE, relatedId: gamesEditorWidgetId }]);
};

const handlerProps = () => ({
  courseId,
  reportSavingError: jest.fn(),
  setIframeOffset: jest.fn(),
  handleDeleteXBlock: jest.fn(),
  handleUnlinkXBlock: jest.fn(),
  handleDuplicateXBlock: jest.fn(),
  handleScrollToXBlock: jest.fn(),
  handleManageXBlockAccess: jest.fn(),
  handleShowLegacyEditXBlockModal: jest.fn(),
  handleEditXBlock: jest.fn(),
  handleCloseLegacyEditorXBlockModal: jest.fn(),
  handleSaveEditedXBlockData: jest.fn(),
  handleFinishXBlockDragging: jest.fn(),
});

describe('a site that removes the Games editor', () => {
  beforeEach(() => {
    initializeMocks();
    mockWaffleFlags();
    addXBlockEditorApps();
  });

  const clickEdit = () => {
    const handlers = handlerProps();
    const { result } = renderHook(() => useMessageHandlers(handlers as any), { wrapper: makeWrapper() });
    act(() => {
      result.current[messageTypes.editXBlock]({ id: usageId });
    });
    return handlers;
  };

  it('has the Games editor open on the unit page before', () => {
    const handlers = clickEdit();
    expect(handlers.handleEditXBlock).toHaveBeenCalledWith('games', usageId);
    expect(handlers.handleShowLegacyEditXBlockModal).not.toHaveBeenCalled();
  });

  it('gets legacy Studio\'s modal on the unit page instead', () => {
    removeGamesEditor();

    const handlers = clickEdit();

    expect(handlers.handleShowLegacyEditXBlockModal).toHaveBeenCalledWith(usageId);
    expect(handlers.handleEditXBlock).not.toHaveBeenCalled();
  });

  it('gets the block\'s own editor where this app\'s editor still opens for a games block', async () => {
    removeGamesEditor();

    render(
      <EditorPage courseId={courseId} blockType="games" blockId={usageId} onCancel={jest.fn()} onSave={jest.fn()} />,
    );

    expect(await screen.findByText(`Block editor iframe for ${usageId}`)).toBeInTheDocument();
    expect(screen.queryByText('Games editor')).not.toBeInTheDocument();
  });
});
