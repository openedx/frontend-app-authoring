import { getSiteConfig, mergeSiteConfig } from '@openedx/frontend-base';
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
const onCancelMock = jest.fn();
const onSaveMock = jest.fn();

describe('AdvancedEditor', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('should call onCancel when receiving "cancel-clicked" message', async () => {
    render(<AdvancedEditor usageKey="test" onCancel={onCancelMock} onSave={onSaveMock} />);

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
    // Should call `onCancel`
    expect(onCancelMock).toHaveBeenCalled();
    expect(onSaveMock).not.toHaveBeenCalled();
  });

  it('should call onSave when receiving "save-clicked" message', () => {
    render(<AdvancedEditor usageKey="test" onCancel={onCancelMock} onSave={onSaveMock} />);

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

    expect(onSaveMock).toHaveBeenCalled();
    expect(onCancelMock).not.toHaveBeenCalled();
  });

  it('should call showToast when receiving "error" message', async () => {
    const { mockShowToast } = initializeMocks();

    render(<AdvancedEditor usageKey="test" onCancel={onCancelMock} onSave={onSaveMock} />);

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

  it('should not call onCancel if the message is from an invalid origin', () => {
    render(<AdvancedEditor usageKey="test" onCancel={onCancelMock} onSave={onSaveMock} />);

    const messageEvent = new MessageEvent('message', {
      data: {
        type: 'xblock-event',
        eventName: 'cancel',
      },
      origin: 'https://invalid-origin.com',
    });

    window.dispatchEvent(messageEvent);

    expect(onCancelMock).not.toHaveBeenCalled();
  });

  // An origin is a scheme, host and port: a CMS served under a path, or configured with a trailing slash, still sends
  // its messages from the bare origin.
  it('accepts messages from the CMS origin when its base URL has a path', () => {
    mergeSiteConfig({ cmsBaseUrl: 'http://localhost:18010/cms/' });
    render(<AdvancedEditor usageKey="test" onCancel={onCancelMock} onSave={onSaveMock} />);

    window.dispatchEvent(
      new MessageEvent('message', {
        data: { type: 'xblock-event', eventName: 'save', data: { state: 'end' } },
        origin: 'http://localhost:18010',
      }),
    );

    expect(onSaveMock).toHaveBeenCalled();
  });

  it('lets the block fill the modal only in fullscreen', async () => {
    const user = userEvent.setup();
    render(<AdvancedEditor usageKey="test" onCancel={onCancelMock} onSave={onSaveMock} />);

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
