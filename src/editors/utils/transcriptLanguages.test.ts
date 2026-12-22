import { createIntl } from 'react-intl';

import { hasTranscripts, transcriptLanguages } from './transcriptLanguages';

const intl = createIntl({ locale: 'en', messages: {} });

describe('transcriptLanguages', () => {
  test('empty list of transcripts returns None', () => {
    expect(transcriptLanguages([], intl)).toEqual('None');
  });
  test('unset gives an empty string', () => {
    expect(transcriptLanguages(['', ''], intl)).toEqual('');
  });
  test('en, fr gives English, French', () => {
    expect(transcriptLanguages(['en', 'fr'], intl)).toEqual('English, French');
  });
});

describe('hasTranscripts', () => {
  test('null returns false', () => {
    expect(hasTranscripts(null)).toEqual(false);
  });
  test('empty list returns false', () => {
    expect(hasTranscripts([])).toEqual(false);
  });
  test('content returns true', () => {
    expect(hasTranscripts(['en'])).toEqual(true);
  });
});
