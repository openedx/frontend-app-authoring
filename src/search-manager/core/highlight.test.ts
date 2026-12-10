import { HIGHLIGHT_POST_TAG as POST, HIGHLIGHT_PRE_TAG as PRE, splitHighlightedText } from './highlight';

describe('splitHighlightedText', () => {
  it('returns no segments for an empty text', () => {
    expect(splitHighlightedText('')).toEqual([]);
  });

  it('returns one plain segment when there is nothing highlighted', () => {
    expect(splitHighlightedText('Intro to circuits')).toEqual([{ text: 'Intro to circuits', highlighted: false }]);
  });

  it('splits a highlighted term in the middle', () => {
    expect(splitHighlightedText(`Intro to ${PRE}circuit${POST}s`)).toEqual([
      { text: 'Intro to ', highlighted: false },
      { text: 'circuit', highlighted: true },
      { text: 's', highlighted: false },
    ]);
  });

  it('splits highlighted terms at the start and at the end', () => {
    expect(splitHighlightedText(`${PRE}Intro${POST} to ${PRE}circuits${POST}`)).toEqual([
      { text: 'Intro', highlighted: true },
      { text: ' to ', highlighted: false },
      { text: 'circuits', highlighted: true },
    ]);
  });

  it('keeps a start tag without an end tag as plain text', () => {
    expect(splitHighlightedText(`Intro to ${PRE}circuits`)).toEqual([
      { text: 'Intro to ', highlighted: false },
      { text: 'circuits', highlighted: false },
    ]);
  });
});
