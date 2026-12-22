/**
 * Engine-agnostic search sort.
 *
 * InstantSearch has no sort parameter: the sort goes in the index name, and each InstantSearch search client
 * reads it with its own convention. `SearchSort` is the neutral form; one function per client writes the
 * index name.
 */

export type SortDirection = 'asc' | 'desc';

/** Sort by `field` in `direction`. */
export interface SortKey {
  field: string;
  direction: SortDirection;
}

/** Sort keys, applied in order. An empty list sorts by relevance. */
export type SearchSort = SortKey[];

// These characters are separators in the index name conventions of the search clients.
const INVALID_FIELD_CHARS = /[:,/]/;

const checkField = (field: string) => {
  if (!field || INVALID_FIELD_CHARS.test(field)) {
    throw new Error(`Invalid sort field: "${field}"`);
  }
};

/**
 * Returns the index name with the sort in `instant-meilisearch`'s convention.
 *
 * ```ts
 * meilisearchIndexName('studio', [{ field: 'last_published', direction: 'desc' }, { field: 'modified', direction: 'desc' }])
 * // → 'studio:last_published:desc,modified:desc'
 * ```
 */
export const meilisearchIndexName = (indexName: string, sort: SearchSort): string => {
  if (sort.length === 0) {
    return indexName;
  }
  const keys = sort.map(({ field, direction }) => {
    checkField(field);
    return `${field}:${direction}`;
  });
  return `${indexName}:${keys.join(',')}`;
};
