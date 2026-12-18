/**
 * Engine-agnostic search filters.
 *
 * Filters are expressed in InstantSearch's `facetFilters` format, which the InstantSearch search clients
 * (`instant-meilisearch`, `typesense-instantsearch-adapter`) translate for each engine:
 *   - top-level entries are combined with AND;
 *   - an inner array is an OR group;
 *   - a value starting with `-` is a negation (the builder adds it only in the `not()` and `noneOf()` methods;
 *     `eq()`/`anyOf()` escape a leading `-` in the value as `\-`).
 *
 * `instant-meilisearch` supports negations since 0.31.6.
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

const negatedTerm = (field: string, value: string) => `${field}:-${value}`;

/**
 * Values come from the backend or the UI, so a `null`/`undefined` can slip through at runtime despite the
 * types. Such a value never widens the results: it is ignored in a list, and a single condition with it
 * matches nothing. A warning is logged outside production so the bug is still visible.
 */
const isMissing = (value: string | null | undefined): value is null | undefined =>
  value === null || value === undefined;

const warnMissing = (field: string) => {
  if (process.env.NODE_ENV !== 'production') {
    // eslint-disable-next-line no-console
    console.warn(`searchFilter: null or undefined value for "${field}"; it cannot match anything.`);
  }
};

/** Removes the missing values of a list, warning if there were any. */
const presentValues = (field: string, values: readonly string[]): string[] => {
  const present = values.filter((value) => !isMissing(value));
  if (present.length < values.length) {
    warnMissing(field);
  }
  return present;
};

/** Returns true if the filter can never match anything, so no search request needs to be sent. */
export const matchesNothing = (filter?: SearchFilter): boolean => (
  !!filter?.some((entry) => typeof entry === 'string' && entry.startsWith(MATCH_NOTHING_PREFIX))
);

/** The conditions shared by `SearchFilterBuilder` and `SearchFilterOrBuilder`; each one decides where they go. */
abstract class ConditionBuilder {
  /** Adds one condition. */
  protected abstract addCondition(condition: string): void;

  /** Adds the conditions of `anyOf(field, values)`, which may be empty. */
  protected abstract addAnyOf(field: string, conditions: string[]): void;

  /** `field` is equal to (or, for list fields, contains) `value`. A missing value matches nothing. */
  eq(field: string, value: string): this {
    checkField(field);
    if (isMissing(value)) {
      warnMissing(field);
      this.addAnyOf(field, []);
    } else {
      this.addCondition(term(field, value));
    }
    return this;
  }

  /** `field` is not equal to (or, for list fields, does not contain) `value`. A missing value matches nothing. */
  not(field: string, value: string): this {
    checkField(field);
    if (isMissing(value)) {
      warnMissing(field);
      this.addAnyOf(field, []);
    } else {
      this.addCondition(negatedTerm(field, value));
    }
    return this;
  }

  /**
   * `field` matches at least one of `values`; missing values are ignored. An empty list matches nothing in
   * `SearchFilterBuilder`, and adds nothing inside `or()`.
   */
  anyOf(field: string, values: readonly string[]): this {
    checkField(field);
    this.addAnyOf(field, presentValues(field, values).map((value) => term(field, value)));
    return this;
  }
}

/**
 * Builds an OR group for `SearchFilterBuilder.or()`. Conditions can be on different fields. Inside an OR,
 * an empty list adds nothing (it does not make the whole filter match nothing).
 */
export class SearchFilterOrBuilder extends ConditionBuilder {
  private readonly conditions: string[] = [];

  protected addCondition(condition: string): void {
    this.conditions.push(condition);
  }

  protected addAnyOf(_field: string, conditions: string[]): void {
    this.conditions.push(...conditions);
  }

  /** Returns the conditions of the group. */
  build(): string[] {
    return [...this.conditions];
  }
}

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
export class SearchFilterBuilder extends ConditionBuilder {
  private readonly entries: SearchFilter = [];

  protected addCondition(condition: string): void {
    this.entries.push(condition);
  }

  protected addAnyOf(field: string, conditions: string[]): void {
    // An empty list matches nothing.
    this.entries.push(conditions.length > 0 ? conditions : `${MATCH_NOTHING_PREFIX}${field}`);
  }

  /** `field` matches none of `values`; missing values are ignored. An empty list adds no condition. */
  noneOf(field: string, values: readonly string[]): this {
    checkField(field);
    presentValues(field, values).forEach((value) => this.not(field, value));
    return this;
  }

  /**
   * At least one of the conditions in `add` matches; they can be on different fields. An empty group adds
   * no condition.
   *
   * ```ts
   * searchFilter().or((any) => any.anyOf('block_type', ['html']).anyOf('content.problem_types', ['choice']))
   * // → [['block_type:html', 'content.problem_types:choice']]
   * ```
   */
  or(add: (any: SearchFilterOrBuilder) => void): this {
    const group = new SearchFilterOrBuilder();
    add(group);
    const conditions = group.build();
    if (conditions.length > 0) {
      this.entries.push(conditions);
    }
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
