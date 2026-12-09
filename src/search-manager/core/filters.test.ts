import {
  searchFilter,
  matchesNothing,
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
  });

  it('keeps values with ":", quotes and " > " as they are', () => {
    expect(searchFilter().eq('tags.level0', 'Say "hi" > A:B').build()).toEqual(['tags.level0:Say "hi" > A:B']);
  });

  it.each(['', 'a:b'])('rejects the invalid field "%s"', (field) => {
    expect(() => searchFilter().eq(field, 'x')).toThrow('Invalid filter field');
    expect(() => searchFilter().not(field, 'x')).toThrow('Invalid filter field');
    expect(() => searchFilter().anyOf(field, [])).toThrow('Invalid filter field');
    expect(() => searchFilter().noneOf(field, [])).toThrow('Invalid filter field');
  });

  it('adds an OR group across fields with or()', () => {
    const built = searchFilter()
      .or((any) =>
        any.anyOf('block_type', ['html', 'video']).anyOf('content.problem_types', ['choice']).eq('type', '-x')
      )
      .build();
    expect(built).toEqual([['block_type:html', 'block_type:video', 'content.problem_types:choice', 'type:\\-x']]);
    expect(searchFilter().or((any) => any.not('type', 'collection')).build()).toEqual([['type:-collection']]);
  });

  it('ignores empty lists inside or(), and adds nothing for an empty group', () => {
    const built = searchFilter().or((any) => any.anyOf('block_type', ['html']).anyOf('content.problem_types', []))
      .build();
    expect(built).toEqual([['block_type:html']]);
    expect(matchesNothing(built)).toBe(false);
    expect(searchFilter().or((any) => any.anyOf('block_type', []).anyOf('content.problem_types', [])).build()).toEqual(
      [],
    );
  });

  it('rejects invalid fields inside or()', () => {
    expect(() => searchFilter().or((any) => any.eq('a:b', 'x'))).toThrow('Invalid filter field');
    expect(() => searchFilter().or((any) => any.anyOf('', []))).toThrow('Invalid filter field');
  });

  describe('missing values (null/undefined at runtime)', () => {
    const missing = undefined as unknown as string;
    let warn: jest.SpyInstance;
    beforeEach(() => {
      warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    });
    afterEach(() => warn.mockRestore());

    it('makes eq() and not() match nothing, so they never widen the results', () => {
      expect(matchesNothing(searchFilter().eq('context_key', missing).build())).toBe(true);
      expect(matchesNothing(searchFilter().not('block_type', missing).build())).toBe(true);
      expect(warn).toHaveBeenCalledTimes(2);
    });

    it('ignores them in anyOf() and noneOf()', () => {
      const values = ['a', null, undefined] as unknown as string[];
      expect(searchFilter().anyOf('usage_key', values).noneOf('block_type', values).build()).toEqual([
        ['usage_key:a'],
        'block_type:-a',
      ]);
      expect(matchesNothing(searchFilter().anyOf('usage_key', [missing]).build())).toBe(true);
      expect(warn).toHaveBeenCalled();
    });

    it('adds nothing for them inside or()', () => {
      expect(searchFilter().or((any) => any.eq('block_type', 'html').eq('type', missing)).build()).toEqual([
        ['block_type:html'],
      ]);
    });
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
  });

  it('is true when the marker comes through and()', () => {
    const fromProp = searchFilter().anyOf('usage_key', []).build();
    expect(matchesNothing(searchFilter().eq('type', 'library_block').and(fromProp).build())).toBe(true);
  });

  it('is false for normal or missing filters', () => {
    expect(matchesNothing(undefined)).toBe(false);
    expect(matchesNothing([])).toBe(false);
    expect(matchesNothing(searchFilter().anyOf('usage_key', ['a']).not('type', 'collection').build())).toBe(false);
  });
});
