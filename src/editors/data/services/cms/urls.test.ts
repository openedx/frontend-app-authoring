import { getConfig, mergeConfig } from '@edx/frontend-platform';
import {
  returnUrl,
  unit,
  libraryV1,
  block,
  blockAncestor,
  blockStudioView,
  courseAssets,
  thumbnailUpload,
  downloadVideoTranscriptURL,
  videoTranscripts,
  downloadVideoHandoutUrl,
  courseDetailsUrl,
  checkTranscriptsForImport,
  replaceTranscript,
  courseAdvanceSettings,
  mediaTranscriptURL,
  videoFeatures,
  courseVideos,
  boundHandlerUrl,
  transcriptXblockV2,
  downloadVideoTranscriptURLV2,
} from './urls';

describe('cms url methods', () => {
  // A Studio other than the test default, set after the module loaded: the URLs must follow the setting as it is
  // when they are built.
  const studio = 'http://urLgoeStOstudiO';
  const configuredStudio = getConfig().STUDIO_BASE_URL;
  beforeAll(() => {
    mergeConfig({ STUDIO_BASE_URL: studio });
  });
  afterAll(() => {
    mergeConfig({ STUDIO_BASE_URL: configuredStudio });
  });
  const blockId = 'block-v1-blOckIDTeST123';
  const v2BlockId = 'lb:blOckIDTeST123';
  const learningContextId = 'lEarnIngCOntextId123';
  const libraryLearningContextId = 'library-v1:libaryId123';
  const courseId = 'course-v1:courseId123';
  const libraryV1Id = 'lib-block-v1:libaryId123';
  const libraryV2Id = 'lib:libaryId123';
  const language = 'la';
  const handout = '/aSSet@hANdoUt';
  const videoId = '123-SOmeVidEOid-213';
  const parameters = 'SomEParAMEterS';
  const handlerName = 'transcript';
  const transcriptHandlerUrl = boundHandlerUrl({ blockId, handlerName });

  describe('return to learning context urls', () => {
    const unitUrl = {
      data: {
        ancestors: [
          {
            id: 'unItUrlTEST',
          },
        ],
      },
    };
    it('returns the library page when given the v1 library', () => {
      expect(returnUrl({
        unitUrl,
        learningContextId: libraryLearningContextId,
        blockId: libraryV1Id,
      }))
        .toEqual(`${studio}/library/${libraryLearningContextId}`);
    });
    // it('throws error when given the v2 library', () => {
    //   expect(() => { returnUrl({ unitUrl, learningContextId: libraryV2Id }); })
    //     .toThrow('Return url not available (or needed) for V2 libraries');
    // });
    it('returns empty url when given the v2 library', () => {
      expect(returnUrl({
        unitUrl,
        learningContextId: libraryV2Id,
        blockId: libraryV2Id,
      })).toEqual('');
    });
    it('returnUrl function should return url with studio, unitUrl, and blockId', () => {
      expect(returnUrl({
        unitUrl,
        learningContextId: courseId,
        blockId,
      }))
        .toEqual(`${studio}/container/${unitUrl.data.ancestors[0].id}#${blockId}`);
    });
    it('returns blank url for v2 block', () => {
      expect(returnUrl({
        unitUrl,
        learningContextId: courseId,
        blockId: v2BlockId,
      }))
        .toEqual('');
    });
    it('throws error if no unit url', () => {
      expect(returnUrl({
        unitUrl: null,
        learningContextId: courseId,
        blockId,
      }))
        .toEqual('');
    });
    it('returns the library page when given the library', () => {
      expect(libraryV1({ learningContextId: libraryV1Id }))
        .toEqual(`${studio}/library/${libraryV1Id}`);
    });
    it('unit function should return url with studio, unitUrl, and blockId', () => {
      expect(unit({ unitUrl, blockId }))
        .toEqual(`${studio}/container/${unitUrl.data.ancestors[0].id}#${blockId}`);
    });
  });
  describe('block', () => {
    it('returns v1 url with studio and blockId', () => {
      expect(block({ blockId }))
        .toEqual(`${studio}/xblock/${blockId}`);
    });
    it('returns v2 url with studio and v2BlockId', () => {
      expect(block({ blockId: v2BlockId }))
        .toEqual(`${studio}/api/xblock/v2/xblocks/${v2BlockId}/fields/`);
    });
  });
  describe('blockAncestor', () => {
    it('returns url with studio, blockId and ancestor query', () => {
      expect(blockAncestor({ blockId }))
        .toEqual(`${block({ blockId })}?fields=ancestorInfo`);
    });
    it('throws error with studio, v2 blockId and ancestor query', () => {
      expect(() => {
        blockAncestor({ blockId: v2BlockId });
      })
        .toThrow('Block ancestor not available (and not needed) for V2 blocks');
    });
  });
  describe('blockStudioView', () => {
    it('returns v1 url with studio, blockId and studio_view query', () => {
      expect(blockStudioView({ blockId }))
        .toEqual(`${block({ blockId })}/studio_view`);
    });
    it('returns v2 url with studio, v2 blockId and studio_view query', () => {
      expect(blockStudioView({ blockId: v2BlockId }))
        .toEqual(`${studio}/api/xblock/v2/xblocks/${v2BlockId}/view/studio_view/`);
    });
  });

  describe('courseAssets', () => {
    it('returns url with studio and learningContextId', () => {
      expect(courseAssets({ learningContextId }))
        .toEqual(`${studio}/assets/${learningContextId}/`);
    });
  });
  describe('thumbnailUpload', () => {
    it('returns url with studio, learningContextId, and videoId', () => {
      expect(thumbnailUpload({ learningContextId, videoId }))
        .toEqual(`${studio}/video_images/${learningContextId}/${videoId}`);
    });
  });
  describe('videoTranscripts', () => {
    it('returns url with studio and blockId', () => {
      expect(videoTranscripts({ blockId }))
        .toEqual(`${block({ blockId })}/handler/studio_transcript/translation`);
    });
  });
  describe('downloadVideoTranscriptURL', () => {
    it('returns url with studio, blockId and language query', () => {
      expect(downloadVideoTranscriptURL({ blockId, language }))
        .toEqual(`${videoTranscripts({ blockId })}?language_code=${language}`);
    });
  });
  describe('downloadVideoHandoutUrl', () => {
    it('returns url with studio and handout', () => {
      expect(downloadVideoHandoutUrl({ handout }))
        .toEqual(`${studio}${handout}`);
    });
    it('keeps a course-specific handout url as it is', () => {
      const assetHandout = '/asset-v1:org+course+run+type@asset+block@handout.pdf';
      expect(downloadVideoHandoutUrl({ handout: assetHandout, learningContextId: 'course-v1:org+course+run' }))
        .toEqual(`${studio}${assetHandout}`);
    });
    it('keeps a /static/ handout outside a course', () => {
      const staticHandout = '/static/handout.pdf';
      expect(downloadVideoHandoutUrl({ handout: staticHandout, learningContextId: 'lib:org:lib' }))
        .toEqual(`${studio}${staticHandout}`);
      expect(downloadVideoHandoutUrl({ handout: staticHandout }))
        .toEqual(`${studio}${staticHandout}`);
    });
    it.each([
      ['W5S1_Handout.pdf', 'W5S1_Handout.pdf'],
      ['week1/handout.pdf', 'week1_handout.pdf'],
      ['My Handout (1).pdf', 'My_Handout__1_.pdf'],
      ['résumé%20v2.pdf', 'résumé%20v2.pdf'],
      ['a-b.pdf', 'a-b.pdf'],
      ['handout.pdf?v=2', 'handout.pdf'],
    ])('resolves the /static/ handout %s to the stored course asset', (name, storedName) => {
      expect(downloadVideoHandoutUrl({ handout: `/static/${name}`, learningContextId: 'course-v1:org+course+run' }))
        .toEqual(`${studio}/asset-v1:org+course+run+type@asset+block@${storedName}`);
    });
  });
  describe('courseDetailsUrl', () => {
    it('returns url with studio and courseKey', () => {
      expect(courseDetailsUrl({ learningContextId }))
        .toEqual(`${studio}/settings/details/${learningContextId}`);
    });
  });
  describe('checkTranscriptsForImport', () => {
    it('returns url with studio and parameters', () => {
      expect(checkTranscriptsForImport({ parameters }))
        .toEqual(`${studio}/transcripts/check?data=${parameters}`);
    });
  });
  describe('replaceTranscript', () => {
    it('returns url with studio and parameters', () => {
      expect(replaceTranscript({ parameters }))
        .toEqual(`${studio}/transcripts/replace?data=${parameters}`);
    });
  });
  describe('courseAdvanceSettings', () => {
    it('returns url with studio and learningContextId', () => {
      expect(courseAdvanceSettings({ learningContextId }))
        .toEqual(`${studio}/api/contentstore/v0/advanced_settings/${learningContextId}`);
    });
  });
  describe('videoFeatures', () => {
    it('returns url with studio and learningContextId', () => {
      expect(videoFeatures())
        .toEqual(`${studio}/video_features/`);
    });
  });
  describe('courseVideos', () => {
    it('returns url with studio and learningContextId', () => {
      expect(courseVideos({ learningContextId }))
        .toEqual(`${studio}/videos/${learningContextId}`);
    });
  });
  describe('mediaTranscriptURL', () => {
    it('returns url with studio', () => {
      const transcriptUrl = 'this-is-a-transcript';
      expect(mediaTranscriptURL({ transcriptUrl }))
        .toEqual(`${studio}${transcriptUrl}`);
    });
  });
  describe('handlerUrl', () => {
    it('returns url with studio, blockId and handlerName', () => {
      expect(boundHandlerUrl({ blockId, handlerName }))
        .toEqual(`${studio}/api/xblock/v2/xblocks/${blockId}/handler_url/transcript/`);
    });
  });
  describe('transcriptXblockV2', () => {
    it('returns url with transcriptHandlerUrl', () => {
      expect(transcriptXblockV2({ transcriptHandlerUrl }))
        .toEqual(`${transcriptHandlerUrl}translation`);
    });
  });
  describe('downloadVideoTranscriptURLV2', () => {
    it('returns url with transcriptHandlerUrl and language', () => {
      expect(downloadVideoTranscriptURLV2({ transcriptHandlerUrl, language }))
        .toEqual(`${transcriptHandlerUrl}translation?language_code=${language}`);
    });
  });
});
