import { getSiteConfig } from '@openedx/frontend-base';
import userEvent from '@testing-library/user-event';

import {
  render,
  initializeMocks,
  waitFor,
  screen,
  act,
  fireEvent,
} from '../testUtils';
import { LibraryBlock } from '../library-authoring/LibraryBlock';
import messages from './messages';
import AdvancedEditor from './AdvancedEditor';

jest.mock('./containers/EditorContainer', () => ({
  EditorModalWrapper: jest.fn(({ children }) => <div>Advanced Editor Iframe{children}</div>),
}));
jest.mock('../library-authoring/LibraryBlock', () => ({
  LibraryBlock: jest.fn(() => <div>Library Block</div>),
}));
const onCloseMock = jest.fn();

describe('AdvancedEditor', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('should call onClose when receiving "cancel-clicked" message', async () => {
    render(<AdvancedEditor usageKey="test" onClose={onCloseMock} />);

    const messageEvent = new MessageEvent('message', {
      data: {
        type: 'xblock-event',
        eventName: 'cancel',
      },
      origin: getSiteConfig().cmsBaseUrl,
    });

    act(() => {
      // Send cancel event
      window.dispatchEvent(messageEvent);
    });

    // Expect open cancel confimation modal
    expect(await screen.findByText(/Are you sure you want to exit the editor/)).toBeInTheDocument();
    // Click on "Discard button"
    const confirmButton = await screen.findByRole('button', { name: 'Discard Changes and Exit' });
    fireEvent.click(confirmButton);
    // Should call `onClose`
    expect(onCloseMock).toHaveBeenCalled();
  });

  it('should call onClose when receiving "save-clicked" message', () => {
    render(<AdvancedEditor usageKey="test" onClose={onCloseMock} />);

    const messageEvent = new MessageEvent('message', {
      data: {
        type: 'xblock-event',
        eventName: 'save',
        data: {
          state: 'end',
        },
      },
      origin: getSiteConfig().cmsBaseUrl,
    });

    window.dispatchEvent(messageEvent);

    expect(onCloseMock).toHaveBeenCalled();
  });

  it('should call showToast when receiving "error" message', async () => {
    const { mockShowToast } = initializeMocks();

    render(<AdvancedEditor usageKey="test" onClose={onCloseMock} />);

    const messageEvent = new MessageEvent('message', {
      data: {
        type: 'xblock-event',
        eventName: 'error',
      },
      origin: getSiteConfig().cmsBaseUrl,
    });

    window.dispatchEvent(messageEvent);

    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalled();
    });
  });

  it('should not call onClose if the message is from an invalid origin', () => {
    render(<AdvancedEditor usageKey="test" onClose={onCloseMock} />);

    const messageEvent = new MessageEvent('message', {
      data: {
        type: 'xblock-event',
        eventName: 'cancel',
      },
      origin: 'https://invalid-origin.com',
    });

    window.dispatchEvent(messageEvent);

    expect(onCloseMock).not.toHaveBeenCalled();
  });

  it('lets the block fill the modal only in fullscreen', async () => {
    const user = userEvent.setup();
    render(<AdvancedEditor usageKey="test" onClose={onCloseMock} />);

    expect(LibraryBlock).toHaveBeenLastCalledWith(
      expect.objectContaining({ fillContainer: false }),
      expect.anything(),
    );

    const toggleButton = await screen.findByRole('button', {
      name: messages.advancedEditorFullscreenButtonAlt.defaultMessage,
    });
    await user.click(toggleButton);

    expect(LibraryBlock).toHaveBeenLastCalledWith(
      expect.objectContaining({ fillContainer: true }),
      expect.anything(),
    );
  });
});
