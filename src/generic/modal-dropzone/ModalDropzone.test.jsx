import {
  SiteProvider,
  initializeMockApp,
  IntlProvider,
  getAuthenticatedHttpClient,
  getSiteConfig,
  mergeSiteConfig,
} from '@openedx/frontend-base';
import { render, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import MockAdapter from 'axios-mock-adapter';

import { uploadAssets, getUploadAssetsUrl } from './data/api';
import ModalDropzone from './ModalDropzone';
import messages from './messages';

let axiosMock;
const courseId = 'course-123';
const file = new File(['test'], 'test.png', { type: 'image/png' });
const fileData = new FormData();
fileData.append('file', file);
const baseUrl = getSiteConfig().cmsBaseUrl || 'http://localhost:18010';

const mockOnClose = jest.fn();
const mockOnCancel = jest.fn();
const mockOnChange = jest.fn();
const mockOnSavingStatus = jest.fn();

const RootWrapper = (props) => (
  <IntlProvider locale="en">
    <SiteProvider>
      <ModalDropzone {...props} />
    </SiteProvider>
  </IntlProvider>
);

const props = {
  isOpen: true,
  fileTypes: ['png'],
  onClose: mockOnClose,
  onCancel: mockOnCancel,
  onChange: mockOnChange,
  onSavingStatus: mockOnSavingStatus,
};

describe('<ModalDropzone />', () => {
  beforeEach(() => {
    initializeMockApp({
      authenticatedUser: {
        userId: 3,
        username: 'abc123',
        administrator: true,
        roles: [],
      },
    });

    axiosMock = new MockAdapter(getAuthenticatedHttpClient());
    jest.clearAllMocks();
  });

  afterEach(() => {
    axiosMock.reset();
  });

  it('renders successfully when open', () => {
    const { getByText } = render(<RootWrapper {...props} />);

    expect(getByText(messages.uploadImageDropzoneText.defaultMessage)).toBeInTheDocument();
  });

  it('calls onClose when close button is clicked', async () => {
    const user = userEvent.setup();
    const { getByText } = render(<RootWrapper {...props} />);
    await user.click(getByText(messages.cancelModal.defaultMessage));

    expect(mockOnClose).toHaveBeenCalled();
  });

  it('calls onCancel when cancel button is clicked', async () => {
    const user = userEvent.setup();
    const { getByText } = render(<RootWrapper {...props} />);
    await user.click(getByText(messages.cancelModal.defaultMessage));

    expect(mockOnCancel).toHaveBeenCalled();
  });

  it('disables the upload button initially', () => {
    const { getByText } = render(<RootWrapper {...props} />);
    const uploadButton = getByText(messages.uploadModal.defaultMessage);

    expect(uploadButton).toBeDisabled();
  });

  it('enables the upload button after a file is selected', async () => {
    const user = userEvent.setup();
    const { getByRole, getByTestId } = render(<RootWrapper {...props} />);
    const dropzoneInput = getByTestId('dropzone-container').querySelector('input[type=file]');

    const uploadButton = getByRole('button', { name: messages.uploadModal.defaultMessage });
    expect(uploadButton).toBeDisabled();
    await user.upload(dropzoneInput, file);

    await waitFor(() => {
      expect(dropzoneInput.files[0]).toStrictEqual(file);
      expect(dropzoneInput.files).toHaveLength(1);
      expect(uploadButton).not.toBeDisabled();
    });
  });

  it('should successfully upload an asset and return the URL', async () => {
    const user = userEvent.setup();
    const mockUrl = `${baseUrl}/assets/course-123/test-file.png`;
    axiosMock.onPost(getUploadAssetsUrl(courseId).href).reply(200, {
      asset: { url: mockUrl },
    });
    const response = await uploadAssets(courseId, fileData, () => {});

    expect(response.asset.url).toBe(mockUrl);

    const { getByRole, getByLabelText, getByTestId } = render(<RootWrapper {...props} />);
    const dropzoneInput = getByTestId('dropzone-container').querySelector('input[type=file]');
    const uploadButton = getByRole('button', { name: messages.uploadModal.defaultMessage });

    await user.upload(dropzoneInput, file);

    await waitFor(() => {
      expect(uploadButton).not.toBeDisabled();
    });

    await user.click(uploadButton);

    expect(getByLabelText(messages.uploadImageDropzoneAlt.defaultMessage)).toBeInTheDocument();
  });

  it('should handle an upload error', async () => {
    axiosMock.onPost(getUploadAssetsUrl(courseId).href).networkError();

    await expect(uploadAssets(courseId, fileData, () => {})).rejects.toThrow('Network Error');
  });

  it('displays a custom error message when the file size exceeds the limit', async () => {
    const user = userEvent.setup();
    const maxSizeInBytes = 20 * 1000 * 1000;
    const expectedErrorMessage = 'Custom error message';

    const { getByText, getByTestId } = render(
      <RootWrapper {...props} maxSize={maxSizeInBytes} invalidFileSizeMore={expectedErrorMessage} />,
    );
    const dropzoneInput = getByTestId('dropzone-container').querySelector('input[type=file]');

    const fileToUpload = new File(
      [new ArrayBuffer(maxSizeInBytes + 1)],
      'test-file.png',
      { type: 'image/png' },
    );

    await user.upload(dropzoneInput, fileToUpload);

    await waitFor(() => {
      expect(getByText(expectedErrorMessage)).toBeInTheDocument();
    });
  });
});

describe('getUploadAssetsUrl', () => {
  it.each([
    ['https://studio.example.com', 'https://studio.example.com/assets/course-v1:a+b+c/'],
    ['https://studio.example.com/', 'https://studio.example.com/assets/course-v1:a+b+c/'],
    ['https://example.com/studio', 'https://example.com/studio/assets/course-v1:a+b+c/'],
    ['https://example.com/studio/', 'https://example.com/studio/assets/course-v1:a+b+c/'],
  ])('builds the upload endpoint from a cmsBaseUrl of %s', (cmsBaseUrl, expected) => {
    mergeSiteConfig({ cmsBaseUrl });
    expect(getUploadAssetsUrl('course-v1:a+b+c').href).toBe(expected);
  });
});
