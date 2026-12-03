import React from 'react';
import {
  screen,
  initializeMocks,
  fireEvent,
  userEvent,
  waitFor,
} from '@src/testUtils';
import * as urls from '@src/editors/data/services/cms/urls';
import {
  courseBlockId,
  renderWithVideoEditor,
  studioEndpointUrl,
} from '@src/editors/containers/VideoEditor/videoEditorTestRender';
import LanguageSelector from './LanguageSelector';

const lang1 = 'kLinGon';
const lang1Code = 'kl';
const lang2 = 'eLvIsh';
const lang2Code = 'el';
const lang3 = 'sImLisH';
const lang3Code = 'sl';

jest.mock('@src/editors/data/constants/video', () => ({
  videoTranscriptLanguages: {
    [lang1Code]: lang1,
    [lang2Code]: lang2,
    [lang3Code]: lang3,
  },
}));

let axiosMock;
const transcriptUrl = urls.videoTranscripts({ studioEndpointUrl, blockId: courseBlockId });

const renderSelector = (language, transcripts) => {
  const stateRef = { current: null };
  const result = renderWithVideoEditor(<LanguageSelector index={1} language={language} />, {
    videoState: { videoId: 'vid', transcripts },
    stateRef,
  });
  return { ...result, stateRef };
};

describe('LanguageSelector', () => {
  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  test('renders component with selected language', () => {
    const { container } = renderSelector(lang1Code, [lang1Code]);
    expect(screen.getByRole('button', { name: 'Languages' })).toBeInTheDocument();
    expect(screen.getByText(lang1)).toBeInTheDocument();
    expect(container.querySelector('input.upload[type="file"]')).toBeInTheDocument();
  });

  test('renders component with no selection', () => {
    renderSelector('', ['']);
    expect(screen.getByText('Select Language')).toBeInTheDocument();
  });

  test('languages already used by other transcripts are disabled', () => {
    const { container } = renderSelector('', [lang1Code, lang2Code, lang3Code, '']);
    fireEvent.click(screen.getByRole('button', { name: 'Languages' }));
    expect(container.querySelectorAll('.disabled.dropdown-item').length).toBe(3);
  });

  test('picking another language moves the transcript to it', async () => {
    axiosMock.onGet(`${transcriptUrl}?language_code=${lang1Code}`).reply(200, 'subtitles');
    axiosMock.onPost(transcriptUrl).reply(200, {});
    const { stateRef } = renderSelector(lang1Code, [lang1Code]);
    fireEvent.click(screen.getByRole('button', { name: 'Languages' }));
    fireEvent.click(screen.getByText(lang2));
    await waitFor(() => expect(stateRef.current.transcripts).toEqual([lang2Code]));
    expect(axiosMock.history.post[0].data.get('new_language_code')).toEqual(lang2Code);
  });

  describe('on an unset transcript', () => {
    const chooseLanguage = async (user, name) => {
      await user.click(screen.getByRole('button', { name: 'Languages' }));
      await user.click(screen.getByRole('button', { name }));
    };

    let pickerClick;
    beforeEach(() => {
      pickerClick = jest.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => {});
    });
    afterEach(() => {
      pickerClick.mockRestore();
    });

    test('choosing a language opens the file picker without changing the language', async () => {
      const user = userEvent.setup();
      const { stateRef } = renderSelector('', ['']);
      await chooseLanguage(user, lang2);
      expect(pickerClick).toHaveBeenCalledTimes(1);
      expect(stateRef.current.transcripts).toEqual(['']);
      expect(axiosMock.history.get).toHaveLength(0);
    });

    test('choosing the same language after cancelling the file picker opens it again', async () => {
      const user = userEvent.setup();
      renderSelector('', ['']);
      await chooseLanguage(user, lang2);
      // The author cancels the file picker: no file is selected, so no change event fires.
      await chooseLanguage(user, lang2);
      expect(pickerClick).toHaveBeenCalledTimes(2);
      expect(axiosMock.history.get).toHaveLength(0);
    });

    test('a file picked after cancelling and choosing another language uploads under that language', async () => {
      axiosMock.onPost(transcriptUrl).reply(200, { edx_video_id: 'vid' });
      const user = userEvent.setup();
      const { container, stateRef } = renderSelector('', ['']);
      await chooseLanguage(user, lang2);
      // The author cancels the file picker and chooses a different language.
      await chooseLanguage(user, lang3);
      const file = new File(['1\n00:00:00,000 --> 00:00:01,000\nHi'], 'captions.srt', { type: 'text/plain' });
      await user.upload(container.querySelector('input.upload[type="file"]'), file);
      await waitFor(() => expect(stateRef.current.transcripts).toEqual([lang3Code]));
      expect(axiosMock.history.post[0].data.get('language_code')).toEqual(lang3Code);
    });
  });
});
