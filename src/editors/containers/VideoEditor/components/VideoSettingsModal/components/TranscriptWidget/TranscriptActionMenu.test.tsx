import React from 'react';
import {
  fireEvent,
  initializeMocks,
  screen,
  userEvent,
  waitFor,
} from '@src/testUtils';
import * as urls from '@src/editors/data/services/cms/urls';
import {
  courseBlockId,
  libraryBlockId,
  libraryId,
  renderWithVideoEditor,
  studioEndpointUrl,
} from '@src/editors/containers/VideoEditor/videoEditorTestRender';
import TranscriptActionMenu from './TranscriptActionMenu';

let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];
const transcriptUrl = urls.videoTranscripts({ studioEndpointUrl, blockId: courseBlockId });

const props = {
  index: 1,
  language: 'en',
  launchDeleteConfirmation: jest.fn(),
};

const openMenu = () => fireEvent.click(screen.getByRole('button', { name: 'Actions dropdown' }));

describe('TranscriptActionMenu', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  it('links to the transcript download of a course block', () => {
    renderWithVideoEditor(<TranscriptActionMenu {...props} />);
    openMenu();
    expect(screen.getByRole('link', { name: 'Download' })).toHaveAttribute('href', `${transcriptUrl}?language_code=en`);
  });

  it('links to the transcript download of a library block, through its handler', async () => {
    axiosMock.onGet(urls.boundHandlerUrl({
      studioEndpointUrl,
      blockId: libraryBlockId,
      handlerName: 'studio_transcript',
    })).reply(200, { handler_url: 'http://handler/' });
    renderWithVideoEditor(<TranscriptActionMenu {...props} />, { learningContextId: libraryId });
    openMenu();
    await waitFor(() =>
      expect(screen.getByRole('link', { name: 'Download' }))
        .toHaveAttribute('href', 'http://handler/translation?language_code=en')
    );
  });

  it('links to the transcript of a video picked from the course videos', () => {
    renderWithVideoEditor(<TranscriptActionMenu {...props} transcriptUrl="/media/en.srt" />);
    openMenu();
    expect(screen.getByRole('link', { name: 'Download' })).toHaveAttribute('href', `${studioEndpointUrl}/media/en.srt`);
  });

  it('asks to confirm deleting', () => {
    renderWithVideoEditor(<TranscriptActionMenu {...props} />);
    openMenu();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(props.launchDeleteConfirmation).toHaveBeenCalled();
  });

  it('replaces the transcript with a picked file', async () => {
    axiosMock.onDelete(transcriptUrl).reply(200);
    axiosMock.onPost(transcriptUrl).reply(200, { edx_video_id: 'vid' });
    const { container } = renderWithVideoEditor(<TranscriptActionMenu {...props} />, {
      videoState: { videoId: 'vid', transcripts: ['en'] },
    });
    const input = container.querySelector('input[type="file"]') as HTMLInputElement;
    await userEvent.upload(input, new File(['1'], 'new.srt'));
    await waitFor(() => expect(axiosMock.history.post).toHaveLength(1));
    expect(axiosMock.history.delete).toHaveLength(1);
  });
});
