import { mergeSiteConfig } from '@openedx/frontend-base';
import { downloadVideoHandoutUrl, mediaTranscriptURL } from './urls';

describe('video editor url methods', () => {
  // A Studio other than the test default, set after the module loaded: the URLs must follow the setting as it is
  // when they are built.
  const studio = 'http://urLgoeStOstudiO';
  beforeEach(() => {
    mergeSiteConfig({ cmsBaseUrl: studio });
  });
  const handout = '/aSSet@hANdoUt';

  describe('downloadVideoHandoutUrl', () => {
    it('returns url with studio and handout', () => {
      expect(downloadVideoHandoutUrl({ handout }))
        .toEqual(`${studio}${handout}`);
    });
  });
  describe('mediaTranscriptURL', () => {
    it('returns url with studio', () => {
      const transcriptUrl = 'this-is-a-transcript';
      expect(mediaTranscriptURL({ transcriptUrl }))
        .toEqual(`${studio}${transcriptUrl}`);
    });
  });
});
