import { getConfig } from '@edx/frontend-platform';
import { videoTranscriptLanguages } from '@src/editors/data/constants/video';
import {
  buildTranscriptUrl,
  getHandoutDownloadUrl,
  getTranscriptDownloadUrl,
  initialVideoState,
  openLanguages,
  videoReducer,
  videoSettings,
} from './videoState';

const studioBaseUrl = () => getConfig().STUDIO_BASE_URL;
const blockId = 'block-v1:Org+TS100+24+type@video+block@123';

describe('videoReducer', () => {
  it('merges updateField payloads into the state', () => {
    const state = videoReducer(initialVideoState, { type: 'updateField', payload: { videoId: 'abc', handout: 'h' } });
    expect(state).toEqual({ ...initialVideoState, videoId: 'abc', handout: 'h' });
    expect(initialVideoState.videoId).toEqual('');
  });

  it('ignores unknown actions', () => {
    expect(videoReducer(initialVideoState, { type: 'other' } as any)).toBe(initialVideoState);
  });
});

describe('videoSettings', () => {
  it('returns the fields to save, and only those', () => {
    const state = { ...initialVideoState, videoSource: 'http://video.mp4', allowTranscriptImport: true };
    const settings = videoSettings(state);
    expect(settings).toEqual({
      videoSource: 'http://video.mp4',
      videoId: '',
      fallbackVideos: ['', ''],
      allowVideoDownloads: false,
      allowVideoSharing: { level: 'block', value: false },
      thumbnail: null,
      transcripts: [],
      selectedVideoTranscriptUrls: {},
      allowTranscriptDownloads: false,
      duration: { startTime: 0, stopTime: 0, total: 0 },
      showTranscriptByDefault: false,
      handout: null,
      licenseType: null,
      licenseDetails: {
        attribution: true,
        noncommercial: false,
        noDerivatives: false,
        shareAlike: false,
      },
    });
  });
});

describe('openLanguages', () => {
  it('returns the languages no transcript uses yet', () => {
    const open = openLanguages(['en', 'fr']);
    expect(open).not.toContain('en');
    expect(open).not.toContain('fr');
    expect(open).toContain('es');
    expect(open).toHaveLength(Object.keys(videoTranscriptLanguages).length - 2);
  });

  it('returns every language when there are no transcripts', () => {
    expect(openLanguages(undefined)).toEqual(Object.keys(videoTranscriptLanguages));
  });
});

describe('download urls', () => {
  it('builds the transcript download url of a course block', () => {
    expect(getTranscriptDownloadUrl({
      isLibrary: false,
      blockId,
      language: 'en',
    })).toEqual(`${studioBaseUrl()}/xblock/${blockId}/handler/studio_transcript/translation?language_code=en`);
  });

  it('builds the transcript download url of a library block from its handler url', () => {
    expect(getTranscriptDownloadUrl({
      isLibrary: true,
      blockId: 'lb:Org:lib1:video:123',
      transcriptHandlerUrl: 'http://handler/',
      language: 'fr',
    })).toEqual('http://handler/translation?language_code=fr');
  });

  it('builds the url of a transcript of a picked video', () => {
    expect(buildTranscriptUrl({ transcriptUrl: '/media/en.srt' }))
      .toEqual(`${studioBaseUrl()}/media/en.srt`);
  });

  it('builds the handout download url', () => {
    expect(getHandoutDownloadUrl({ handout: '/asset-v1:x+type@asset+block@h.pdf' }))
      .toEqual(`${studioBaseUrl()}/asset-v1:x+type@asset+block@h.pdf`);
  });

  it('uses the handout url Studio resolved', () => {
    expect(getHandoutDownloadUrl({ handout: '/static/h.pdf', handoutUrl: '/asset-v1:x+type@asset+block/h.pdf' }))
      .toEqual(`${studioBaseUrl()}/asset-v1:x+type@asset+block/h.pdf`);
  });

  it.each([
    '//cdn.example.com/asset-v1:x+type@asset+block/h.pdf',
    'https://example.com/h.pdf',
  ])('uses a full handout url as is: %s', (handoutUrl) => {
    expect(getHandoutDownloadUrl({ handout: '/static/h.pdf', handoutUrl })).toEqual(handoutUrl);
  });
});
