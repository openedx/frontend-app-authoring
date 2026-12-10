import {
  buildInitialVideoState,
  determineVideoSources,
  parseCourseLicense,
  parseLicense,
  parseTranscripts,
  parseVideoSharingSetting,
} from './loadVideo';

const courseBlockId = 'block-v1:Org+TS100+24+type@video+block@123';
const libraryBlockId = 'lb:Org:lib1:video:123';

const studioViewWithTranscripts = 'de descarga debajo del video.&#34;, &#34;value&#34;: &#34;&#34;, &#34;type&#34;: '
  + '&#34;Generic&#34;, &#34;options&#34;: []}, &#34;transcripts&#34;: {&#34;explicitly_set&#34;: false, '
  + '&#34;default_value&#34;: {}, &#34;field_name&#34;: &#34;transcripts&#34;, &#34;value&#34;: {&#34;aa&#34;: '
  + '&#34;non_existent_dummy_file_name&#34;, &#34;en&#34;: &#34;external video-en.txt&#34;}, &#34;type&#34;: '
  + '&#34;VideoTranslations&#34;, &#34;options&#34;: []}, &#34;youtube_id_0_75&#34;: {';
const studioViewWithoutTranscripts = '&#34;transcripts&#34;: {&#34;explicitly_set&#34;: false, &#34;value&#34;: {}, '
  + '&#34;type&#34;: &#34;VideoTranslations&#34;}, &#34;youtube_id_0_75&#34;: {';
const blockLicense = (value: string) => (
  `sOMeHTml data-metadata &#34;license&#34; &#34;value&#34;: &#34;${value}&#34;, &#34;type&#34;`
);

describe('determineVideoSources', () => {
  const edxVideoId = 'EDxviDEoiD';
  const youtubeId = 'yOuTuBEiD';
  const youtubeUrl = `https://youtu.be/${youtubeId}`;
  const html5Sources = ['htmLOne', 'hTMlTwo', 'htMLthrEE'];

  it('uses the youtube url as source and the html5 sources as fallbacks', () => {
    expect(determineVideoSources({ edxVideoId, youtubeId, html5Sources })).toEqual({
      videoUrl: youtubeUrl,
      videoId: edxVideoId,
      fallbackVideos: html5Sources,
    });
  });

  it('returns only the edx video id when there is nothing else', () => {
    expect(determineVideoSources({ edxVideoId, youtubeId: '', html5Sources: null })).toEqual({
      videoUrl: '',
      videoId: edxVideoId,
      fallbackVideos: [],
    });
  });

  it('uses the first html5 source as source and the rest as fallbacks when there is no youtube id', () => {
    expect(determineVideoSources({ edxVideoId: '', youtubeId: '', html5Sources })).toEqual({
      videoUrl: 'htmLOne',
      videoId: '',
      fallbackVideos: ['hTMlTwo', 'htMLthrEE'],
    });
  });

  it('returns empty values when there are no sources', () => {
    expect(determineVideoSources({ edxVideoId: '', youtubeId: '', html5Sources: [] })).toEqual({
      videoUrl: '',
      videoId: '',
      fallbackVideos: [],
    });
  });
});

describe('parseVideoSharingSetting', () => {
  it.each([
    [null, true, { level: 'block', value: true }],
    ['per-video', false, { level: 'block', value: false }],
    ['all-on', false, { level: 'course', value: true }],
    ['all-off', true, { level: 'course', value: false }],
  ])('course setting %s, block setting %s', (courseSetting, blockSetting, expected) => {
    expect(parseVideoSharingSetting({ courseSetting, blockSetting })).toEqual(expected);
  });
});

describe('parseTranscripts', () => {
  it('returns the languages in the studio view', () => {
    expect(parseTranscripts({ transcriptsData: studioViewWithTranscripts })).toEqual(['aa', 'en']);
  });

  it('returns an empty array when there are no transcripts', () => {
    expect(parseTranscripts({ transcriptsData: studioViewWithoutTranscripts })).toEqual([]);
    expect(parseTranscripts({ transcriptsData: undefined })).toEqual([]);
  });

  it('returns an empty array when the studio view cannot be parsed', () => {
    const consoleError = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(parseTranscripts({ transcriptsData: 'tHiSiSaBAdDaTa' })).toEqual([]);
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });
});

describe('parseLicense', () => {
  it('returns no license when there is no data', () => {
    expect(parseLicense({ licenseData: null, level: 'course' })).toEqual([null, {}]);
  });

  it('returns no license when the block has none', () => {
    const noLicense = 'sOMeHTml data-metadata &#34;license&#34; &#34;value&#34;= null, &#34;type&#34;';
    expect(parseLicense({ licenseData: noLicense, level: 'block' })).toEqual([null, {}]);
  });

  it('parses all rights reserved', () => {
    expect(parseLicense({ licenseData: blockLicense('all-rights-reserved'), level: 'block' }))
      .toEqual(['all-rights-reserved', {}]);
  });

  it('parses creative commons options and version', () => {
    expect(parseLicense({ licenseData: blockLicense('creative-commons: ver=4.0 BY NC ND'), level: 'block' }))
      .toEqual(['creative-commons', { by: true, nc: true, nd: true }, '4.0']);
  });

  it('parses a course license string, defaulting the version', () => {
    expect(parseLicense({ licenseData: 'creative-commons: BY SA', level: 'course' }))
      .toEqual(['creative-commons', { by: true, sa: true }, '4.0']);
  });
});

describe('parseCourseLicense', () => {
  it('maps the course license to license details', () => {
    expect(parseCourseLicense('creative-commons: ver=4.0 BY NC')).toEqual({
      courseLicenseType: 'creative-commons',
      courseLicenseDetails: {
        attribution: true,
        noncommercial: true,
        noDerivatives: undefined,
        shareAlike: undefined,
      },
    });
  });

  it('returns no license when there is none', () => {
    expect(parseCourseLicense(undefined).courseLicenseType).toBeNull();
  });
});

describe('buildInitialVideoState', () => {
  const metadata = {
    download_track: true,
    download_video: false,
    edx_video_id: 'edx-video',
    youtube_id_1_0: 'yOuTuBEiD',
    html5_sources: ['http://fallback.mp4'],
    end_time: '00:01:00',
    start_time: '00:00:10',
    handout: '/handout.pdf',
    show_captions: true,
    thumbnail: 'http://thumb.png',
    public_access: true,
  };
  const block = {
    display_name: 'Video',
    data: '',
    metadata,
    video_sharing_options: 'per-video',
  };
  const studioView = { html: `${studioViewWithTranscripts} ${blockLicense('all-rights-reserved')}` };

  it('builds the state from the block and its studio view', () => {
    expect(buildInitialVideoState({ block, studioView, blockId: courseBlockId })).toEqual({
      videoSource: 'https://youtu.be/yOuTuBEiD',
      videoId: 'edx-video',
      fallbackVideos: ['http://fallback.mp4'],
      allowVideoDownloads: false,
      allowVideoSharing: { level: 'block', value: true },
      transcripts: ['aa', 'en'],
      selectedVideoTranscriptUrls: undefined,
      allowTranscriptDownloads: true,
      showTranscriptByDefault: true,
      duration: { startTime: 10000, stopTime: 60000, total: 0 },
      handout: '/handout.pdf',
      licenseType: 'all-rights-reserved',
      licenseDetails: {
        attribution: undefined,
        noncommercial: undefined,
        noDerivatives: undefined,
        shareAlike: undefined,
      },
      thumbnail: 'http://thumb.png',
      allowTranscriptImport: false,
    });
  });

  it('keeps the handout url Studio resolved', () => {
    const state = buildInitialVideoState({
      block: { ...block, handout_url: '/asset-v1:o+c+r+type@asset+block/handout.pdf' },
      studioView,
      blockId: courseBlockId,
    });
    expect(state.handoutUrl).toEqual('/asset-v1:o+c+r+type@asset+block/handout.pdf');
  });

  it('reads the studio view content of a library block', () => {
    const state = buildInitialVideoState({
      block,
      studioView: { content: studioViewWithTranscripts },
      blockId: libraryBlockId,
    });
    expect(state.transcripts).toEqual(['aa', 'en']);
  });

  it('uses the selected video url instead of the block one', () => {
    const state = buildInitialVideoState({
      block,
      studioView,
      blockId: courseBlockId,
      selectedVideoUrl: 'http://other.mp4',
    });
    expect(state.videoSource).toEqual('http://other.mp4');
  });

  it('uses the data of a video picked from the course videos', () => {
    const videos = [{
      edx_video_id: 'picked',
      client_video_id: 'picked.mp4',
      course_video_image_url: 'http://picked.png',
      created: '',
      duration: 42,
      status: 'Ready',
      status_nontranslated: 'Ready',
      transcripts: ['es'],
      transcript_urls: { es: '/es.srt' },
    }];
    const state = buildInitialVideoState({
      block,
      studioView,
      videos,
      blockId: courseBlockId,
      selectedVideoId: 'picked',
    });
    expect(state).toMatchObject({
      videoId: 'picked',
      videoSource: '',
      thumbnail: 'http://picked.png',
      transcripts: ['es'],
      selectedVideoTranscriptUrls: { es: '/es.srt' },
      duration: { startTime: 0, stopTime: 0, total: 42 },
    });
  });

  it('keeps the block data when the picked video is not in the course videos', () => {
    const state = buildInitialVideoState({ block, studioView, blockId: courseBlockId, selectedVideoId: 'missing' });
    expect(state.videoId).toEqual('edx-video');
  });

  it('builds an empty state when there is no block yet', () => {
    expect(buildInitialVideoState({ blockId: '' })).toMatchObject({
      videoSource: '',
      videoId: '',
      fallbackVideos: [],
      transcripts: [],
      licenseType: null,
      allowVideoSharing: { level: 'block', value: undefined },
    });
  });
});
