import React from 'react';
import {
  fireEvent,
  initializeMocks,
  screen,
  waitFor,
} from '@src/testUtils';
import * as urls from '@src/editors/data/services/cms/urls';
import {
  courseBlockId,
  renderWithVideoEditor,
  studioEndpointUrl,
} from '@src/editors/containers/VideoEditor/videoEditorTestRender';
import Transcript from './Transcript';

jest.mock(
  './TranscriptActionMenu',
  () =>
    jest.fn(({ launchDeleteConfirmation }) => (
      <button type="button" onClick={launchDeleteConfirmation}>TranscriptActionMenu</button>
    )),
);
jest.mock('./LanguageSelector', () => jest.fn(() => <div>LanguageSelector</div>));

let axiosMock;
const transcriptUrl = urls.videoTranscripts({ studioEndpointUrl, blockId: courseBlockId });

const renderTranscript = (props, videoState = {}) => {
  const stateRef = { current: null };
  renderWithVideoEditor(<Transcript index={0} {...props} />, { videoState, stateRef });
  return stateRef;
};

describe('Transcript', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  it('shows a language selector and a delete button for a transcript without a language', () => {
    renderTranscript({ language: '' });
    expect(screen.getByText('LanguageSelector')).toBeInTheDocument();
    expect(screen.getByRole('button')).toBeInTheDocument();
    expect(screen.queryByText('TranscriptActionMenu')).not.toBeInTheDocument();
  });

  it('shows the action menu for a transcript with a language', () => {
    renderTranscript({ language: 'en', transcriptUrl: 'url' });
    expect(screen.getByText('TranscriptActionMenu')).toBeInTheDocument();
  });

  it('asks for confirmation before deleting, and can be cancelled', () => {
    renderTranscript({ language: '' });
    fireEvent.click(screen.getByRole('button'));
    expect(screen.getByText('Delete this transcript?')).toBeInTheDocument();
    expect(screen.getByText('Are you sure you want to delete this transcript?')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(screen.queryByText('Delete this transcript?')).not.toBeInTheDocument();
  });

  it('deletes the transcript once confirmed', async () => {
    axiosMock.onDelete(transcriptUrl).reply(200);
    const stateRef = renderTranscript({ language: 'es' }, { videoId: 'vid', transcripts: ['en', 'es'] });
    fireEvent.click(screen.getByText('TranscriptActionMenu'));
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.queryByText('Delete this transcript?')).not.toBeInTheDocument();
    await waitFor(() => expect(stateRef.current.transcripts).toEqual(['en']));
    expect(JSON.parse(axiosMock.history.delete[0].data)).toEqual({ lang: 'es', edx_video_id: 'vid' });
  });
});
