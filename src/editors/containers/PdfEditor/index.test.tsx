import { getConfig } from '@edx/frontend-platform';
import MockAdapter from 'axios-mock-adapter';
import { initializeMocks } from '@src/testUtils';
import PdfEditor from '@src/editors/containers/PdfEditor/index';
import { editorRender } from '@src/editors/editorTestRender';
import { initialPdfState, PdfState } from '@src/editors/containers/PdfEditor/contexts';
import messages from '@src/editors/containers/PdfEditor/components/messages';
import downloadMessages from '@src/editors/containers/PdfEditor/components/sections/messages';
import uploadMessages from '@src/editors/sharedComponents/UploadWidget/messages';
import editorMessages from '@src/editors/containers/EditorContainer/messages';
import { fireEvent, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const studio = getConfig().STUDIO_BASE_URL;
const blockId = 'block-v1:Test+TS102+2026+type@pdf+block@pdf-block-id';
const blockUrl = `${studio}/xblock/${blockId}`;
const loadUrl = `${blockUrl}/handler/load_pdf`;

const render = () =>
  editorRender(
    <PdfEditor onClose={() => undefined} returnFunction={() => () => undefined} />,
    {
      blockId,
      blockType: 'pdf',
      learningContextId: 'course-v1:Test+TS102+2026',
    },
  );

describe('PdfEditor', () => {
  let axiosMock: MockAdapter;
  beforeEach(() => {
    axiosMock = initializeMocks().axiosMock;
    // The block and its unit, which the editor container waits for.
    axiosMock.onGet(blockUrl).reply(200, {
      id: blockId,
      display_name: 'PDF',
      category: 'pdf',
      data: '',
      metadata: { display_name: 'PDF' },
    });
    axiosMock.onGet(`${blockUrl}?fields=ancestorInfo`).reply(200, {
      ancestors: [{
        id: 'block-v1:Test+TS102+2026+type@vertical+block@unit',
        display_name: 'Unit',
        category: 'vertical',
        has_children: true,
      }],
    });
  });

  const setBlock = (state?: Partial<PdfState>) => {
    axiosMock.onGet(loadUrl).reply(200, { ...initialPdfState(), url: 'https://example.com/example.pdf', ...state });
  };

  it('fetches a block and renders.', async () => {
    // Slightly different loader to show spinner.
    axiosMock.onGet(loadUrl).withDelayInMs(200).reply(200, initialPdfState());
    const screen = render();
    await waitFor(() => screen.getByText(messages.blockLoading.defaultMessage));
    // And then should show the block.
    await waitFor(() => screen.getByText(downloadMessages.allowDownloadLabel.defaultMessage));
  });
  it('handles failure gracefully.', async () => {
    axiosMock.onGet(loadUrl).reply(500, {});
    const screen = render();
    await waitFor(() => screen.getByText(messages.blockFailed.defaultMessage));
  });
  it('hides the download options if downloads are universally disabled', async () => {
    setBlock({ disableAllDownload: true });
    const screen = render();
    await waitFor(() => screen.getByText(uploadMessages.courseFileHint.defaultMessage));
    expect(screen.queryAllByLabelText(downloadMessages.allowDownloadLabel.defaultMessage)).toEqual([]);
  });
  it('submits changes to the cms', async () => {
    axiosMock.onPost(blockUrl).reply(200, {
      data: {
        id: blockId,
        data: null,
        metadata: {
          display_name: 'PDF',
        },
      },
    });
    const user = userEvent.setup();
    setBlock();
    const screen = render();
    await waitFor(() => screen.getByText(uploadMessages.courseFileHint.defaultMessage));
    const dropdown = screen.getByLabelText(uploadMessages.actionsDropdown.defaultMessage);
    await user.click(dropdown);
    const toggle = await waitFor(() => screen.getByText(uploadMessages.manualUrlChange.defaultMessage));
    await user.click(toggle);
    const field = await waitFor(() => screen.getByLabelText(uploadMessages.urlFieldLabel.defaultMessage));
    fireEvent.change(field, { target: { value: 'https://somewhere.com/stuff.pdf' } });
    const saveButton = screen.getByLabelText(editorMessages.saveButtonAriaLabel.defaultMessage);
    await user.click(saveButton);
    await waitFor(() => expect(axiosMock.history.post[0].url).toEqual(blockUrl));
    const request = axiosMock.history.post[0];
    expect(JSON.parse(request.data).metadata).toMatchObject({
      url: 'https://somewhere.com/stuff.pdf',
      display_name: 'PDF',
    });
  });
});
