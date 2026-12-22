import { meilisearchIndexName } from './sort';

describe('meilisearchIndexName', () => {
  it('returns the index name as it is when there is no sort (relevance)', () => {
    expect(meilisearchIndexName('studio', [])).toBe('studio');
  });

  it('adds one sort key', () => {
    expect(meilisearchIndexName('studio', [{ field: 'display_name', direction: 'asc' }])).toBe(
      'studio:display_name:asc',
    );
    expect(meilisearchIndexName('studio', [{ field: 'created', direction: 'desc' }])).toBe('studio:created:desc');
  });

  it('joins several sort keys in order', () => {
    expect(meilisearchIndexName('studio', [
      { field: 'last_published', direction: 'desc' },
      { field: 'modified', direction: 'desc' },
    ])).toBe('studio:last_published:desc,modified:desc');
  });

  it.each(['a:b', 'a,b', 'a/b', ''])('rejects the invalid field "%s"', (field) => {
    expect(() => meilisearchIndexName('studio', [{ field, direction: 'asc' }])).toThrow('Invalid sort field');
  });
});
