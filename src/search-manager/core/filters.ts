/**
 * Engine-agnostic search filters.
 *
 * Filters are expressed in InstantSearch's `facetFilters` format, which the InstantSearch search clients
 * (`instant-meilisearch`, `typesense-instantsearch-adapter`) translate for each engine:
 *   - top-level entries are combined with AND;
 *   - an inner array is an OR group;
 *   - a value starting with `-` is a negation (the builder adds it only in `not()`/`noneOf()`;
 *     `eq()`/`anyOf()` escape a leading `-` in the value as `\-`).
 */

/** A single condition (`"field:value"`) or an OR group of conditions. */
export type FacetFilter = string | string[];

/** A filter in InstantSearch `facetFilters` format. */
export type SearchFilter = FacetFilter[];

/**
 * Marks a filter that cannot match anything, e.g. `anyOf('usage_key', [])`. Search hooks check it with
 * `matchesNothing()` and return an empty result without querying the engine. The field name is kept to
 * help debugging (e.g. when the marker shows up in a query key).
 */
const MATCH_NOTHING_PREFIX = '__match_nothing__:';

// The search clients split a condition on `:`, so a field cannot contain it.
const checkField = (field: string) => {
  if (!field || field.includes(':')) {
    throw new Error(`Invalid filter field: "${field}"`);
  }
};

const escapeValue = (value: string) => (value.startsWith('-') ? `\\${value}` : value);

const term = (field: string, value: string) => `${field}:${escapeValue(value)}`;

/** Returns true if the filter can never match anything, so no search request needs to be sent. */
export const matchesNothing = (filter?: SearchFilter): boolean => (
  !!filter?.some((entry) => typeof entry === 'string' && entry.startsWith(MATCH_NOTHING_PREFIX))
);

/**
 * Builds a `SearchFilter`. All conditions are combined with AND.
 *
 * ```ts
 * const extraFilter = searchFilter()
 *   .eq('type', 'library_block')
 *   .when(!!libraryId, (b) => b.eq('context_key', libraryId!))
 *   .noneOf('block_type', ['unit', 'section'])
 *   .and(contextExtraFilter)
 *   .build();
 * ```
 */
export class SearchFilterBuilder {
  private readonly entries: SearchFilter = [];

  /** `field` is equal to (or, for list fields, contains) `value`. */
  eq(field: string, value: string): this {
    checkField(field);
    this.entries.push(term(field, value));
    return this;
  }

  /** `field` is not equal to (or, for list fields, does not contain) `value`. */
  not(field: string, value: string): this {
    checkField(field);
    this.entries.push(`${field}:-${value}`);
    return this;
  }

  /** `field` matches at least one of `values`. An empty list matches nothing. */
  anyOf(field: string, values: readonly string[]): this {
    checkField(field);
    if (values.length === 0) {
      this.entries.push(`${MATCH_NOTHING_PREFIX}${field}`);
    } else {
      this.entries.push(values.map((value) => term(field, value)));
    }
    return this;
  }

  /** `field` matches none of `values`. An empty list adds no condition. */
  noneOf(field: string, values: readonly string[]): this {
    checkField(field);
    values.forEach((value) => this.not(field, value));
    return this;
  }

  /** Adds the conditions in `add` only when `condition` is true. */
  when(condition: boolean, add: (builder: this) => void): this {
    if (condition) {
      add(this);
    }
    return this;
  }

  /** Adds all the conditions of an already-built filter, e.g. one received from a context or a prop. */
  and(other?: SearchFilter): this {
    if (other) {
      this.entries.push(...other.map((entry) => (Array.isArray(entry) ? [...entry] : entry)));
    }
    return this;
  }

  /** Returns the filter as plain data (a new copy on each call). */
  build(): SearchFilter {
    return this.entries.map((entry) => (Array.isArray(entry) ? [...entry] : entry));
  }
}

/** Starts building a `SearchFilter`. */
export const searchFilter = () => new SearchFilterBuilder();
