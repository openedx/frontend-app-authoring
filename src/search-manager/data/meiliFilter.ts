/**
 * Temporary bridge: converts a `SearchFilter` (InstantSearch `facetFilters` format) into the filter syntax of
 * the `meilisearch` client that Authoring still uses. Remove it when search-manager switches to the
 * InstantSearch search client.
 */
import { matchesNothing, type FacetFilter, type SearchFilter } from '../core/filters';

/** A filter in Meilisearch's array form: top-level entries are ANDed, inner arrays are ORed. */
export type MeiliFilter = (string | string[])[];

const quote = (value: string) => `"${value.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

const toCondition = (condition: string): string => {
  // Fields never contain `:`, so the first `:` separates the field from the value.
  const index = condition.indexOf(':');
  const field = condition.slice(0, index);
  const rawValue = condition.slice(index + 1);
  // Escaped `\-`: the `-` is part of the value.
  if (rawValue.startsWith('\\-')) {
    return `${field} = ${quote(rawValue.slice(1))}`;
  }
  // Leading `-`: negation.
  if (rawValue.startsWith('-')) {
    return `NOT ${field} = ${quote(rawValue.slice(1))}`;
  }
  return `${field} = ${quote(rawValue)}`;
};

const toEntry = (entry: FacetFilter): string | string[] => {
  if (typeof entry === 'string' && matchesNothing([entry])) {
    // The marker keeps the field after its prefix (`__match_nothing__:usage_key`): render a filter that
    // matches nothing, in case a hook did not skip the search.
    return `${entry.slice(entry.indexOf(':') + 1)} IN []`;
  }
  return Array.isArray(entry) ? entry.map(toCondition) : toCondition(entry);
};

/** Converts a `SearchFilter` into a Meilisearch filter. */
export const toMeiliFilter = (filter: SearchFilter = []): MeiliFilter => filter.map(toEntry);
