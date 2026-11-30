import {
  searchFilter,
  matchesNothing,
  matchNothingField,
  parseTerm,
  type SearchFilter,
} from './filters';

describe('filter builder', () => {
  it('builds an empty filter', () => {
    expect(searchFilter().build()).toEqual([]);
  });

  it('adds equality conditions combined with AND', () => {
    expect(searchFilter().eq('type', 'library_block').eq('context_key', 'lib:Org:lib1').build()).toEqual([
      'type:library_block',
      'context_key:lib:Org:lib1',
    ]);
  });

  it('adds negated conditions', () => {
    expect(searchFilter().not('publish_status', 'never').build()).toEqual(['publish_status:-never']);
  });

  it('adds an OR group with anyOf, even for a single value', () => {
    expect(searchFilter().anyOf('usage_key', ['a', 'b']).build()).toEqual([['usage_key:a', 'usage_key:b']]);
    expect(searchFilter().anyOf('block_type', ['unit']).build()).toEqual([['block_type:unit']]);
  });

  it('adds one negated condition per value with noneOf', () => {
    expect(searchFilter().noneOf('block_type', ['unit', 'section']).build()).toEqual([
      'block_type:-unit',
      'block_type:-section',
    ]);
    expect(searchFilter().noneOf('block_type', []).build()).toEqual([]);
  });

  it('escapes values that start with "-" so they are not read as negations', () => {
    const built = searchFilter().eq('display_name', '-intro').anyOf('tags.taxonomy', ['-x']).build();
    expect(built).toEqual(['display_name:\\-intro', ['tags.taxonomy:\\-x']]);
    expect(parseTerm(built[0] as string)).toEqual({ field: 'display_name', value: '-intro', negated: false });
  });

  it('keeps values with ":", quotes and " > " as they are', () => {
    expect(searchFilter().eq('tags.level0', 'Say "hi" > A:B').build()).toEqual(['tags.level0:Say "hi" > A:B']);
  });

  it('only adds the conditions inside when() if the condition is true', () => {
    const libraryId: string | undefined = 'lib:Org:lib1';
    const built = searchFilter()
      .when(!!libraryId, (b) => b.eq('context_key', libraryId))
      .when(false, (b) => b.eq('type', 'collection'))
      .build();
    expect(built).toEqual(['context_key:lib:Org:lib1']);
  });

  it('combines an already-built filter with and()', () => {
    const fromContext: SearchFilter = ['type:library_block', ['block_type:html', 'block_type:problem']];
    const built = searchFilter().eq('context_key', 'lib:Org:lib1').and(fromContext).and(undefined).build();
    expect(built).toEqual([
      'context_key:lib:Org:lib1',
      'type:library_block',
      ['block_type:html', 'block_type:problem'],
    ]);
  });

  it('does not share arrays with the filters it receives or returns', () => {
    const fromContext: SearchFilter = [['block_type:html']];
    const builder = searchFilter().and(fromContext);
    const built = builder.build();
    (built[0] as string[]).push('block_type:video');
    expect(fromContext).toEqual([['block_type:html']]);
    expect(builder.build()).toEqual([['block_type:html']]);
  });
});

describe('matchesNothing', () => {
  it('is true when anyOf received an empty list', () => {
    const built = searchFilter().eq('context_key', 'course-v1:Org+C+R').anyOf('usage_key', []).build();
    expect(matchesNothing(built)).toBe(true);
    expect(matchNothingField(built[1])).toBe('usage_key');
  });

  it('is true when the marker comes through and()', () => {
    const fromProp = searchFilter().anyOf('usage_key', []).build();
    expect(matchesNothing(searchFilter().eq('type', 'library_block').and(fromProp).build())).toBe(true);
  });

  it('is false for normal or missing filters', () => {
    expect(matchesNothing(undefined)).toBe(false);
    expect(matchesNothing([])).toBe(false);
    expect(matchesNothing(searchFilter().anyOf('usage_key', ['a']).not('type', 'collection').build())).toBe(false);
    expect(matchNothingField('type:collection')).toBeUndefined();
    expect(matchNothingField(['type:collection'])).toBeUndefined();
  });
});

describe('parseTerm', () => {
  it('splits on the first ":" so values can contain ":"', () => {
    expect(parseTerm('usage_key:lb:Org:lib1:html:abc')).toEqual({
      field: 'usage_key',
      value: 'lb:Org:lib1:html:abc',
      negated: false,
    });
  });

  it('detects negations', () => {
    expect(parseTerm('block_type:-unit')).toEqual({ field: 'block_type', value: 'unit', negated: true });
  });

  it('rejects conditions without a field', () => {
    expect(() => parseTerm('no-field')).toThrow('Invalid filter condition');
    expect(() => parseTerm(':value')).toThrow('Invalid filter condition');
  });
});
