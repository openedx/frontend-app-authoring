import { getHandoutDownloadUrl } from './selectors';

describe('getHandoutDownloadUrl', () => {
  const download = getHandoutDownloadUrl.resultFunc('http://studio');

  it('uses the handout url Studio resolved', () => {
    expect(download({ handout: '/static/h.pdf', handoutUrl: '/asset-v1:x+type@asset+block@h.pdf' }))
      .toEqual('http://studio/asset-v1:x+type@asset+block@h.pdf');
  });

  it('falls back to the saved handout', () => {
    expect(download({ handout: '/asset-v1:x+type@asset+block@h.pdf', handoutUrl: null }))
      .toEqual('http://studio/asset-v1:x+type@asset+block@h.pdf');
  });

  it.each([
    '//cdn.example.com/asset-v1:x+type@asset+block/h.pdf',
    'https://example.com/h.pdf',
  ])('uses a full handout url as is: %s', (handoutUrl) => {
    expect(download({ handout: '/static/h.pdf', handoutUrl })).toEqual(handoutUrl);
  });
});
