/**
 * Engine-agnostic search client.
 *
 * The browser queries the search engine directly, through the InstantSearch search client interface, so each engine
 * plugs in with its InstantSearch adapter. `SearchClient` is the part of that interface
 * Authoring uses, and `createSearchClient()` builds one from the credential of an index.
 */
import { instantMeiliSearch } from '@meilisearch/instant-meilisearch';

import type { SearchFilter } from './filters';
import { meilisearchIndexName, type SearchSort } from './sort';

/** The search engines this MFE has a client for. */
export const SEARCH_ENGINES = ['meilisearch'] as const;
export type SearchEngine = typeof SEARCH_ENGINES[number];

/** What the browser needs to search one index: the engine, its public URL, the index name and a scoped key. */
export interface SearchCredential {
  engine: SearchEngine;
  url: string;
  indexName: string;
  apiKey: string;
}

/** The InstantSearch search parameters Authoring uses. */
export interface SearchParams {
  query?: string;
  facetFilters?: SearchFilter;
  facets?: string[];
  /** The most values to return for each facet. Engines have different defaults, so always set it with `facets`. */
  maxValuesPerFacet?: number;
  hitsPerPage?: number;
  /** The page to return, starting at 0. */
  page?: number;
  attributesToRetrieve?: string[];
  attributesToHighlight?: string[];
  attributesToSnippet?: string[];
  highlightPreTag?: string;
  highlightPostTag?: string;
  /** Only search these attributes for the query. */
  restrictSearchableAttributes?: string[];
}

export interface SearchRequest {
  /** The index name, with the sort in the convention of the client. */
  indexName: string;
  params: SearchParams;
}

export interface SearchResponse {
  hits: Record<string, any>[];
  nbHits: number;
  /** The page of these hits, starting at 0. */
  page: number;
  /** How many pages there are, as far as the engine knows: a next page exists if `page + 1 < nbPages`. */
  nbPages: number;
  hitsPerPage: number;
  /** The count of each value of the requested facets. */
  facets?: Record<string, Record<string, number>>;
}

export interface FacetValuesRequest {
  indexName: string;
  params: SearchParams & {
    facetName: string;
    /** Facet values that start with this text. */
    facetQuery?: string;
  };
}

export interface FacetValuesResponse {
  facetHits: { value: string; count: number; }[];
}

/** The part of the InstantSearch search client interface that Authoring uses. */
export interface SearchClient {
  search(requests: SearchRequest[]): Promise<{ results: SearchResponse[]; }>;
  searchForFacetValues(requests: FacetValuesRequest[]): Promise<FacetValuesResponse[]>;
}

/** A search client for one index, and a function to build requests to it. */
export interface IndexSearchClient {
  searchClient: SearchClient;
  /**
   * Builds a request to the index of the credential, sorted by `sort` (by relevance if empty). It also builds the
   * requests of `searchForFacetValues()`, which ignore the sort.
   */
  searchRequest<P extends SearchParams>(request: { sort?: SearchSort; params: P; }): { indexName: string; params: P; };
}

/**
 * A Meilisearch client, built with `instant-meilisearch`.
 *
 * `instant-meilisearch` keeps every response in a cache that cannot be turned off, so the client empties it before
 * each call. React Query is the only cache, and its invalidations always reach the engine.
 */
const createMeilisearchClient = (credential: SearchCredential): IndexSearchClient => {
  const { searchClient: meilisearchClient } = instantMeiliSearch(credential.url, credential.apiKey);
  const searchClient: SearchClient = {
    search(requests) {
      meilisearchClient.clearCache();
      return meilisearchClient.search(requests);
    },
    searchForFacetValues(requests) {
      meilisearchClient.clearCache();
      return meilisearchClient.searchForFacetValues(requests);
    },
  };
  return {
    searchClient,
    searchRequest: ({ sort = [], params }) => ({
      indexName: meilisearchIndexName(credential.indexName, sort),
      params,
    }),
  };
};

/**
 * Builds a search client from the credential of one index, with the InstantSearch adapter of its engine. Build a new
 * one when the credential changes: the client keeps the key.
 */
export const createSearchClient = (credential: SearchCredential): IndexSearchClient => {
  const { engine } = credential;
  switch (engine) {
    case 'meilisearch':
      return createMeilisearchClient(credential);
    default:
      throw new Error(`Unsupported search engine: "${engine as string}"`);
  }
};
