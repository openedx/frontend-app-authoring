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
import { fireEvent, RenderResult, waitFor } from '@testing-library/react';
import userEvent, { UserEvent } from '@testing-library/user-event';
import fileMessage from '@src/files-and-videos/generic/messages';

const studio = getConfig().STUDIO_BASE_URL;

const courseBlockId = 'block-v1:Test+TS102+2026+type@pdf+block@pdf-block-id';
const courseBlockUrl = `${studio}/xblock/${courseBlockId}`;
const courseHandlerUrl = `${courseBlockUrl}/handler`;
const courseLoadUrl = `${courseHandlerUrl}/load_pdf`;

const libraryBlockId = 'lb:Test:TL100:pdf:pdf-block';
const libraryBlockUrl = `${studio}/api/xblock/v2/xblocks/${libraryBlockId}`;
const libraryFieldsUrl = `${libraryBlockUrl}/fields/`;
const libraryResolveHandlerBase = `${libraryBlockUrl}/handler_url`;
const libraryHandlerBase = `${studio}/xblock/resolved_handler/${libraryBlockId}/handler`;
const libraryLoadUrl = `${studio}/xblock/resolved_handler/${libraryBlockId}/handler/load_pdf`;

declare interface RenderOptions {
  blockId?: string;
  learningContextId?: string;
}

const render = (options: RenderOptions = {}) =>
  editorRender(
    <PdfEditor onClose={() => undefined} returnFunction={() => () => undefined} />,
    {
      blockId: options.blockId || courseBlockId,
      blockType: 'pdf',
      learningContextId: options.learningContextId || 'course-v1:Test+TS102+2026',
    },
  );

describe('PdfEditor', () => {
  let axiosMock: MockAdapter;
  beforeEach(() => {
    axiosMock = initializeMocks().axiosMock;
    // The block and its unit, which the editor container waits for.
  });

  const baseCourseBlockMocks = () => {
    axiosMock.onGet(courseBlockUrl).reply(200, {
      id: courseBlockId,
      display_name: 'PDF',
      category: 'pdf',
      data: '',
      metadata: { display_name: 'PDF' },
    });
    axiosMock.onGet(`${courseBlockUrl}?fields=ancestorInfo`).reply(200, {
      ancestors: [{
        id: 'block-v1:Test+TS102+2026+type@vertical+block@unit',
        display_name: 'Unit',
        category: 'vertical',
        has_children: true,
      }],
    });
  };

  const baseLibraryCourseMocks = () => {
    axiosMock.onGet(libraryFieldsUrl).reply(200, {
      display_name: 'PDF',
      metadata: { display_name: 'PDF' },
    });
  };

  const setCourseBlock = (state?: Partial<PdfState>) => {
    axiosMock.onGet(courseLoadUrl).reply(200, {
      ...initialPdfState(),
      url: 'https://example.com/example.pdf',
      ...state,
    });
  };

  const setLibraryBlock = (state?: Partial<PdfState>) => {
    axiosMock.onGet(libraryLoadUrl).reply(200, {
      ...initialPdfState(),
      url: 'https://example.com/example.pdf',
      ...state,
    });
  };

  it('fetches a block and renders.', async () => {
    // Slightly different loader to show spinner.
    baseCourseBlockMocks();
    axiosMock.onGet(courseLoadUrl).withDelayInMs(200).reply(200, initialPdfState());
    const screen = render();
    await waitFor(() => screen.getByText(messages.blockLoading.defaultMessage));
    // And then should show the block.
    await waitFor(() => screen.getByText(downloadMessages.allowDownloadLabel.defaultMessage));
  });
  it('handles failure gracefully.', async () => {
    baseCourseBlockMocks();
    axiosMock.onGet(courseLoadUrl).reply(500, {});
    const screen = render();
    await waitFor(() => screen.getByText(messages.blockFailed.defaultMessage));
  });
  it('hides the download options if downloads are universally disabled', async () => {
    baseCourseBlockMocks();
    setCourseBlock({ disableAllDownload: true });
    const screen = render();
    await waitFor(() => screen.getByText(uploadMessages.courseFileHint.defaultMessage));
    expect(screen.queryAllByLabelText(downloadMessages.allowDownloadLabel.defaultMessage)).toEqual([]);
  });
  it('submits changes to the cms', async () => {
    baseCourseBlockMocks();
    axiosMock.onPost(courseBlockUrl).reply(200, {
      data: {
        id: courseBlockId,
        data: null,
        metadata: {
          display_name: 'PDF',
        },
      },
    });
    const user = userEvent.setup();
    setCourseBlock();
    const screen = render();
    await waitFor(() => screen.getByText(uploadMessages.courseFileHint.defaultMessage));
    const dropdown = screen.getByLabelText(uploadMessages.actionsDropdown.defaultMessage);
    await user.click(dropdown);
    const toggle = await waitFor(() => screen.getByText(uploadMessages.manualUrl.defaultMessage));
    await user.click(toggle);
    const field = await waitFor(() => screen.getByLabelText(uploadMessages.urlFieldLabel.defaultMessage));
    fireEvent.change(field, { target: { value: 'https://somewhere.com/stuff.pdf' } });
    const saveButton = screen.getByLabelText(editorMessages.saveButtonAriaLabel.defaultMessage);
    await user.click(saveButton);
    await waitFor(() => expect(axiosMock.history.post[0].url).toEqual(courseBlockUrl));
    const request = axiosMock.history.post[0];
    expect(JSON.parse(request.data).metadata).toMatchObject({
      url: 'https://somewhere.com/stuff.pdf',
      display_name: 'PDF',
    });
  });

  const prepForUpload = async (screen: RenderResult, user: UserEvent): Promise<HTMLElement> => {
    const dropdown = screen.getByLabelText(uploadMessages.actionsDropdown.defaultMessage);
    const input = screen.getByLabelText(fileMessage.fileInputAriaLabel.defaultMessage);
    const spy = jest.spyOn(input, 'click');
    await user.click(dropdown);
    await user.click(screen.getByText(uploadMessages.replaceFile.defaultMessage));
    await waitFor(() => expect(spy).toHaveBeenCalled());
    return input;
  };

  it('Handles a PDF without triggering autoconversion', async () => {
    baseCourseBlockMocks();
    axiosMock.onPost(`${studio}/assets/course-v1:Test+TS102+2026/`).withDelayInMs(500).reply(
      201,
      {
        asset: {
          portable_url: '/static/asset-v1:course-v1:Org+COURSE+RUN+type@asset+block@my-test-doc.pdf',
        },
      },
    );
    const user = userEvent.setup();
    setCourseBlock({ conversionAvailable: true });
    const screen = render();
    await waitFor(() => screen.getByText(uploadMessages.courseFileHint.defaultMessage));
    const input = await prepForUpload(screen, user);
    await user.upload(
      input,
      new File(
        ['beep'],
        'my-test-doc.pdf',
        { type: 'application/pdf' },
      ),
    );
    await waitFor(() => screen.getByText(uploadMessages.uploading.defaultMessage));
    await waitFor(() => screen.getByText('my-test-doc.pdf'));
  });
  it('Autoconverts in courses', async () => {
    baseCourseBlockMocks();
    axiosMock.onPost(`${studio}/assets/course-v1:Test+TS102+2026/`).withDelayInMs(500).reply(
      201,
      {
        asset: {
          portable_url: '/static/asset-v1:course-v1:Org+COURSE+RUN+type@asset+block@my-test-doc.docx',
        },
      },
    );
    axiosMock.onPost(
      `${courseHandlerUrl}/convert_pdf`,
    ).withDelayInMs(200).reply(200, { url: 'https://example.com/path/to/revised.pdf' });
    const user = userEvent.setup();
    setCourseBlock({ conversionAvailable: true });
    const screen = render();
    await waitFor(() => screen.getByText(uploadMessages.courseFileHint.defaultMessage));
    const input = await prepForUpload(screen, user);
    await user.upload(
      input,
      new File(
        ['beep'],
        'my-test-doc.docx',
        { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
      ),
    );
    await waitFor(() => screen.getByText(uploadMessages.uploading.defaultMessage));
    await waitFor(() => screen.getByText('revised.pdf'));
    screen.getByDisplayValue(
      '/static/asset-v1:course-v1:Org+COURSE+RUN+type@asset+block@my-test-doc.docx',
    );
  });
  it('Autoconverts in libraries', async () => {
    baseLibraryCourseMocks();
    axiosMock.onPut(
      `${studio}/api/libraries/v2/blocks/${libraryBlockId}/assets/static/my-test-doc.docx`,
    )
      .withDelayInMs(500).reply(
        201,
        {
          path: 'static/my-test-doc.docx',
        },
      );
    axiosMock.onGet(
      `${libraryResolveHandlerBase}/load_pdf/`,
    ).reply(
      200,
      { handler_url: libraryLoadUrl },
    );
    axiosMock.onGet(
      `${libraryResolveHandlerBase}/convert_pdf/`,
    ).reply(
      200,
      { handler_url: `${libraryHandlerBase}/convert_pdf/` },
    );
    axiosMock.onPost(
      `${libraryHandlerBase}/convert_pdf/`,
    ).withDelayInMs(200).reply(200, { url: '/static/revised.pdf' });
    const user = userEvent.setup();
    setLibraryBlock({ conversionAvailable: true });
    const screen = render({ learningContextId: 'lib:Test:TL100', blockId: 'lb:Test:TL100:pdf:pdf-block' });
    await waitFor(() => screen.getByText(uploadMessages.libraryFileHint.defaultMessage));
    const input = await prepForUpload(screen, user);
    await user.upload(
      input,
      new File(
        ['beep'],
        'my-test-doc.docx',
        { type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' },
      ),
    );
    await waitFor(() => screen.getByText(uploadMessages.uploading.defaultMessage));
    await waitFor(() => screen.getByText('revised.pdf'));
    screen.getByDisplayValue('/static/my-test-doc.docx');
  });
});
