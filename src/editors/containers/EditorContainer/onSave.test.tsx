import { act } from '@testing-library/react';
import {
  screen,
  fireEvent,
  initializeMocks,
  waitFor,
  within,
} from '@src/testUtils';
import { editorRender } from '@src/editors/editorTestRender';
import EditorContainer from '.';
import TitleHeader from './components/TitleHeader';
import * as hooks from './hooks';

// The built-in save. Stubbed so we can tell whether the container fell back to
// it or honoured the `onSave` override.
const mockBuiltInSave = jest.fn();
// The cancel flow's first step. Shared so tests can assert it was, or was not,
// reached.
const mockOpenCancelConfirmModal = jest.fn();

// The title header is tested on its own. Stubbed, and a jest.fn so the props
// the container hands it can be asserted.
jest.mock('./components/TitleHeader', () => ({ __esModule: true, default: jest.fn(() => null) }));

jest.mock('./hooks', () => ({
  ...jest.requireActual('./hooks'),
  handleCancel: () => jest.fn(),
  cancelConfirmModalToggle: () => ({
    isCancelConfirmOpen: false,
    openCancelConfirmModal: mockOpenCancelConfirmModal,
    closeCancelConfirmModal: jest.fn(),
  }),
  useBlockSave: jest.fn(() => ({
    handleSave: mockBuiltInSave,
    isCreating: false,
    saveFailed: false,
    clearSaveFailed: jest.fn(),
    createFailed: false,
    createFailedError: null,
    clearCreateFailed: jest.fn(),
  })),
}));

// A new block (empty id): the container is initialized at once, with nothing
// to fetch, so these tests are only about the override.
const contextOptions = { learningContextId: 'lib:Org:lib1', blockId: '', blockType: 'html' };

const renderContainer = (props: Partial<React.ComponentProps<typeof EditorContainer>> = {}) =>
  editorRender(
    <EditorContainer
      getContent={() => ({})}
      isDirty={() => false}
      onClose={jest.fn()}
      {...props}
    >
      <div>editor body</div>
    </EditorContainer>,
    contextOptions,
  );

describe('EditorContainer onSave override', () => {
  beforeEach(() => {
    initializeMocks();
    mockBuiltInSave.mockClear();
    mockOpenCancelConfirmModal.mockClear();
    (hooks.useBlockSave as jest.Mock).mockClear();
  });

  it('uses the built-in save when no override is given', () => {
    renderContainer();
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    expect(mockBuiltInSave).toHaveBeenCalledTimes(1);
  });

  it('calls the override instead of the built-in save', () => {
    const onSave = jest.fn();
    renderContainer({ onSave });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(mockBuiltInSave).not.toHaveBeenCalled();
  });

  it('still runs validateEntry first and blocks the override when it fails', () => {
    const onSave = jest.fn();
    const validateEntry = jest.fn(() => false);
    renderContainer({ onSave, validateEntry });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    expect(validateEntry).toHaveBeenCalledTimes(1);
    expect(onSave).not.toHaveBeenCalled();
    expect(mockBuiltInSave).not.toHaveBeenCalled();
  });

  it('lets the override through when validateEntry passes', () => {
    const onSave = jest.fn();
    const validateEntry = jest.fn(() => true);
    renderContainer({ onSave, validateEntry });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    expect(validateEntry).toHaveBeenCalledTimes(1);
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  // The plugin can be waiting on an upload for a while before it sends
  // anything. Leaving the page in that window must still warn.
  it('keeps the leave-page warning armed until the override has resolved', async () => {
    let finish;
    const onSave = jest.fn(() =>
      new Promise<void>((resolve) => {
        finish = resolve;
      })
    );
    renderContainer({ onSave, isDirty: () => true });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    const leaving = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(leaving);
    expect(leaving.defaultPrevented).toBe(true);

    await act(async () => {
      finish();
    });
    const leavingAfter = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(leavingAfter);
    expect(leavingAfter.defaultPrevented).toBe(false);
  });

  it('shows the save-failed message and keeps the editor dirty when the override rejects', async () => {
    const onSave = jest.fn(() => Promise.reject(new Error('handler said no')));
    renderContainer({ onSave, isDirty: () => true });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    expect(await screen.findByText(/Content save failed/)).toBeInTheDocument();
    expect(mockBuiltInSave).not.toHaveBeenCalled();
  });

  // A second request would race the first: one failing re-enables the form
  // while the other can still succeed and close the editor.
  it('ignores further Save clicks while the override is still saving', async () => {
    let finish;
    const onSave = jest.fn(() =>
      new Promise<void>((resolve) => {
        finish = resolve;
      })
    );
    renderContainer({ onSave });
    const saveButton = screen.getByRole('button', { name: /save changes/i });
    // Two clicks before React has re-rendered, as a double-click delivers them.
    act(() => {
      saveButton.click();
      saveButton.click();
    });
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(saveButton).toBeDisabled();

    fireEvent.click(saveButton);
    expect(onSave).toHaveBeenCalledTimes(1);

    await act(async () => {
      finish();
    });
  });

  // The request is out; it cannot be taken back. Cancelling now would let
  // the author discard an editor whose content is about to be persisted.
  it('refuses Cancel and the close icon while the override is still saving', async () => {
    let finish;
    const onSave = jest.fn(() =>
      new Promise<void>((resolve) => {
        finish = resolve;
      })
    );
    renderContainer({ onSave, isDirty: () => true });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));

    const cancel = screen.getByRole('button', { name: /discard changes and return/i });
    const close = screen.getByRole('button', { name: /exit the editor/i });
    expect(cancel).toBeDisabled();
    expect(close).toBeDisabled();
    fireEvent.click(cancel);
    fireEvent.click(close);
    expect(mockOpenCancelConfirmModal).not.toHaveBeenCalled();

    await act(async () => {
      finish();
    });
  });

  it('lets the author cancel again once the override has failed', async () => {
    const onSave = jest.fn(() => Promise.reject(new Error('handler said no')));
    renderContainer({ onSave, isDirty: () => true });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    expect(await screen.findByText(/Content save failed/)).toBeInTheDocument();

    const cancel = screen.getByRole('button', { name: /discard changes and return/i });
    expect(cancel).toBeEnabled();
    fireEvent.click(cancel);
    expect(mockOpenCancelConfirmModal).toHaveBeenCalledTimes(1);
  });

  it('lets the author save again once the override has failed', async () => {
    const onSave = jest.fn(() => Promise.reject(new Error('handler said no')));
    renderContainer({ onSave, isDirty: () => true });
    const saveButton = screen.getByRole('button', { name: /save changes/i });
    fireEvent.click(saveButton);
    expect(await screen.findByText(/Content save failed/)).toBeInTheDocument();

    expect(saveButton).toBeEnabled();
    fireEvent.click(saveButton);
    expect(onSave).toHaveBeenCalledTimes(2);
    await waitFor(() => expect(saveButton).toBeEnabled());
  });

  // The title is edited in this container's header, outside the editor body.
  // The override reads it once, when it sends; a change after that would be
  // dropped when the save lands and the editor closes.
  it('locks the title while the override is saving, and unlocks it if the save fails', async () => {
    const titleProps = () => (TitleHeader as unknown as jest.Mock).mock.lastCall[0];
    let fail;
    const onSave = jest.fn(() =>
      new Promise<void>((_resolve, reject) => {
        fail = reject;
      })
    );
    renderContainer({ onSave, isDirty: () => true });
    expect(titleProps().isEditDisabled).toBe(false);

    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    expect(titleProps().isEditDisabled).toBe(true);

    await act(async () => {
      fail(new Error('handler said no'));
    });
    expect(titleProps().isEditDisabled).toBe(false);
  });

  // An override need not be async: one that throws before returning anything
  // is a failed save like any other, and must not leave Save disabled.
  it('treats an override that throws as a failed save', async () => {
    const onSave = jest.fn(() => {
      throw new Error('could not even start');
    });
    renderContainer({ onSave, isDirty: () => true });
    const saveButton = screen.getByRole('button', { name: /save changes/i });
    fireEvent.click(saveButton);

    expect(await screen.findByText(/Content save failed/)).toBeInTheDocument();
    expect(saveButton).toBeEnabled();
    expect(mockBuiltInSave).not.toHaveBeenCalled();
  });

  it('clears the save-failed message when it is dismissed', async () => {
    const onSave = jest.fn(() => Promise.reject(new Error('handler said no')));
    renderContainer({ onSave, isDirty: () => true });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    // The toast sits outside the modal, which hides everything but itself from
    // the accessibility tree, hence `hidden: true`.
    const toast = await screen.findByRole('alert', { hidden: true });
    expect(toast).toHaveTextContent(/Content save failed/);

    fireEvent.click(within(toast).getByRole('button', { name: /close/i, hidden: true }));
    await waitFor(() => expect(screen.queryByText(/Content save failed/)).not.toBeInTheDocument());
  });

  it('shows no failure message when the override resolves', async () => {
    const onSave = jest.fn(() => Promise.resolve());
    renderContainer({ onSave });
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(screen.queryByText(/Content save failed/)).not.toBeInTheDocument();
  });

  // Safari, and Firefox on macOS, do not move focus to a clicked button, so a
  // field that commits on blur (the title header does) would keep its edit
  // out of the save. Save blurs it first, as Chrome does on the click.
  it.each([
    ['the override', true],
    ['the built-in save', false],
  ])('commits a field still being edited before %s runs', (_label, useOverride) => {
    const order: string[] = [];
    const onSave = useOverride
      ? jest.fn(() => {
        order.push('save');
      })
      : null;
    mockBuiltInSave.mockImplementation(() => {
      order.push('save');
    });
    editorRender(
      <EditorContainer getContent={() => ({})} isDirty={() => false} onClose={jest.fn()} onSave={onSave}>
        <input aria-label="pending" onBlur={() => order.push('blur')} />
      </EditorContainer>,
      contextOptions,
    );
    screen.getByLabelText('pending').focus();
    fireEvent.click(screen.getByRole('button', { name: /save changes/i }));
    expect(order).toEqual(['blur', 'save']);
  });
});
