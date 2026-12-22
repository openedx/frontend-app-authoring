import {
  HIGHLIGHT_POST_TAG as POST,
  HIGHLIGHT_PRE_TAG as PRE,
  highlightedValue,
  splitHighlightedText,
} from './highlight';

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

describe('highlightedValue', () => {
  const hit = {
    display_name: 'Intro',
    description: 'A long description',
    published: { display_name: 'Intro v1' },
    last_published: null,
    _highlightResult: {
      display_name: { value: `${PRE}Intro${POST}` },
      description: { value: `A long ${PRE}description${POST}` },
      published: { display_name: { value: `${PRE}Intro${POST} v1` } },
      last_published: { value: 'null' },
    },
    _snippetResult: {
      description: { value: `…${PRE}description${POST}` },
    },
  };

  it('returns the highlighted value of a field', () => {
    expect(highlightedValue(hit, 'display_name')).toBe(`${PRE}Intro${POST}`);
  });

  it('prefers the snippet', () => {
    expect(highlightedValue(hit, 'description')).toBe(`…${PRE}description${POST}`);
  });

  it('reads a nested field', () => {
    expect(highlightedValue(hit, 'published.display_name')).toBe(`${PRE}Intro${POST} v1`);
  });

  it('returns undefined for a field that is not a text', () => {
    // instant-meilisearch turns null into the text "null"
    expect(highlightedValue(hit, 'last_published')).toBeUndefined();
  });

  it('returns undefined for a missing field or a hit without highlights', () => {
    expect(highlightedValue(hit, 'content.html_content')).toBeUndefined();
    expect(highlightedValue({ display_name: 'Intro' }, 'display_name')).toBeUndefined();
  });
});
