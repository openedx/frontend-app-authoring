import { camelCaseObject, getConfig } from '@edx/frontend-platform';
import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';
import { ContainerType } from '../../generic/key-utils';
import {
  SEARCH_ENGINES,
  type IndexSearchClient,
  type SearchCredential,
  type SearchEngine,
  type SearchRequest,
} from '../core/client';
import { matchesNothing, searchFilter, type SearchFilter } from '../core/filters';
import { HIGHLIGHT_POST_TAG, HIGHLIGHT_PRE_TAG, highlightedValue } from '../core/highlight';
import type { SearchSort, SortDirection } from '../core/sort';

export { SEARCH_ENGINES, type SearchCredential, type SearchEngine } from '../core/client';

export const getContentSearchConfigUrl = () =>
  new URL(
    'api/content_search/v2/studio/',
    getConfig().STUDIO_BASE_URL,
  ).href;

/** The separator used for hierarchical tags in the search index, e.g. tags.level1 = "Subject > Math > Calculus" */
export const TAG_SEP = ' > ';

export enum SearchSortOption {
  RELEVANCE = '', // Default; sorts results by keyword search ranking
  TITLE_AZ = 'display_name:asc',
  TITLE_ZA = 'display_name:desc',
  NEWEST = 'created:desc',
  OLDEST = 'created:asc',
  RECENTLY_PUBLISHED = 'last_published:desc',
  RECENTLY_MODIFIED = 'modified:desc',
}

/** Converts sort options like `display_name:asc` into the core's sort keys. */
const toSearchSort = (options: SearchSortOption[] = []): SearchSort =>
  options.map((option) => {
    const [field, direction] = option.split(':');
    return { field, direction: direction as SortDirection };
  });

/**
 * The most values to return for each facet. 100 is Meilisearch's default `maxValuesPerFacet`, an index setting that
 * `instant-meilisearch` cannot change per search; other engines read the parameter.
 */
const MAX_VALUES_PER_FACET = 100;

export enum PublishStatus {
  Published = 'published',
  Modified = 'modified',
  NeverPublished = 'never',
}

export const allPublishFilters: PublishStatus[] = Object.values(PublishStatus);

/**
 * Course blocks and library content (components, containers, collections) live in separate indexes.
 */
export type SearchIndexType = 'course' | 'library';

/** The search credential of each index. */
export type ContentSearchConfig = Record<SearchIndexType, SearchCredential>;

const toSearchCredential = (data: Record<string, string>): SearchCredential => {
  if (!SEARCH_ENGINES.includes(data.engine as SearchEngine)) {
    throw new Error(`Unsupported search engine: "${data.engine}"`);
  }
  return {
    engine: data.engine as SearchEngine,
    url: data.url,
    indexName: data.index_name,
    apiKey: data.api_key,
  };
};

/**
 * Get the content search configuration from the CMS.
 *
 * Each index has its own credential, under `course` and `library`, because a key minted for one index finds nothing
 * in the other. Older backends return one Meilisearch key at the top level that covers both indexes, with
 * `course_index_name` and `library_index_name`, or only `index_name` when one index holds both.
 */
export const getContentSearchConfig = async (): Promise<ContentSearchConfig> => {
  const url = getContentSearchConfigUrl();
  const { data } = await getAuthenticatedHttpClient().get(url);
  const credential = (indexType: SearchIndexType): SearchCredential => (
    data[indexType] ? toSearchCredential(data[indexType]) : {
      engine: 'meilisearch',
      url: data.url,
      indexName: data[`${indexType}_index_name`] ?? data.index_name,
      apiKey: data.api_key,
    }
  );
  return { course: credential('course'), library: credential('library') };
};

/**
 * Detailed "content" of an XBlock/component, from the block's index_dictionary function. Contents depends on the type.
 */
export interface ContentDetails {
  htmlContent?: string;
  capaContent?: string;
  childUsageKeys?: Array<string>;
  childDisplayNames?: Array<string>;
  [k: string]: any;
}

/**
 * The index field that holds a tag path: "tags.taxonomy" for a taxonomy (e.g. "Subject"), "tags.level0" for its
 * tags (e.g. "Subject > Math"), "tags.level1" for their children, and so on.
 */
const tagField = (tagPath: string) => {
  const depth = tagPath.split(TAG_SEP).length;
  return depth === 1 ? 'tags.taxonomy' : `tags.level${depth - 2}`;
};

/**
 * Given tag paths like ["Difficulty > Hard", "Subject > Math"], build a filter that requires all of them
 * (AND, not OR).
 */
const tagsSearchFilter = (tagPaths: string[] = []): SearchFilter => (
  tagPaths.reduce((filter, tagPath) => filter.eq(tagField(tagPath), tagPath), searchFilter()).build()
);

/** Filter to only include these block types. An empty list adds no condition. */
const blockTypesSearchFilter = (blockTypes: string[] = []): SearchFilter => (
  searchFilter().when(blockTypes.length > 0, (b) => b.anyOf('block_type', blockTypes)).build()
);

/**
 * The tags that are associated with a search result, at various levels of the tag hierarchy.
 */
export interface ContentHitTags {
  taxonomy?: string[];
  level0?: string[];
  level1?: string[];
  level2?: string[];
  level3?: string[];
}

/**
 * Information about a single XBlock returned in the search results
 * Defined in edx-platform/openedx/core/djangoapps/content/search/documents.py
 */
interface BaseContentHit {
  id: string;
  type: 'course_block' | 'library_block' | 'collection' | 'library_container';
  displayName: string;
  usageKey: string;
  blockId: string;
  /** The course or library ID */
  contextKey: string;
  org: string;
  breadcrumbs: Array<{ displayName: string; }>;
  tags: ContentHitTags;
  /** Same fields with <mark>...</mark> highlights */
  formatted: { displayName: string; content?: ContentDetails; description?: string; };
  created: number;
  modified: number;
}

/**
 * Information about a single XBlock returned in the search results
 * Defined in edx-platform/openedx/core/djangoapps/content/search/documents.py
 */
export interface ContentHit extends BaseContentHit {
  /** The block_type part of the usage key. What type of XBlock this is. */
  blockType: string;
  /**
   * Breadcrumbs:
   * - First one is the name of the course/library itself.
   * - After that is the name and usage key of any parent Section/Subsection/Unit/etc.
   */
  type: 'course_block' | 'library_block';
  breadcrumbs: [
    { displayName: string; },
    ...Array<{ displayName: string; usageKey: string; }>,
  ];
  description?: string;
  content?: ContentDetails;
  lastPublished: number | null;
  collections: { displayName?: string[]; key?: string[]; };
  units: { displayName?: string[]; key?: string[]; };
  published?: ContentPublishedData;
  publishStatus: PublishStatus;
  formatted: BaseContentHit['formatted'] & { published?: ContentPublishedData; };
}

/**
 * Information about the published data of single Xblock returned in search results
 * Defined in edx-platform/openedx/core/djangoapps/content/search/documents.py
 */
export interface ContentPublishedData {
  description?: string;
  displayName?: string;
  numChildren?: number;
  content?: ContentDetails;
}

/**
 * Information about a single collection returned in the search results
 * Defined in edx-platform/openedx/core/djangoapps/content/search/documents.py
 */
export interface CollectionHit extends BaseContentHit {
  type: 'collection';
  description: string;
  numChildren?: number;
  published?: ContentPublishedData;
}

/**
 * Information about a single container returned in the search results
 * Defined in edx-platform/openedx/core/djangoapps/content/search/documents.py
 */
interface ContainerHitContent {
  childUsageKeys?: string[];
  childDisplayNames?: string[];
}
export interface ContainerHit extends BaseContentHit {
  type: 'library_container';
  blockType: ContainerType; // This should be expanded to include other container types
  numChildren?: number;
  published?: ContentPublishedData;
  publishStatus: PublishStatus;
  formatted: BaseContentHit['formatted'] & { published?: ContentPublishedData; };
  content?: ContainerHitContent;
  sections?: { displayName?: string[]; key?: string[]; };
  subsections?: { displayName?: string[]; key?: string[]; };
}

export type HitType = ContentHit | CollectionHit | ContainerHit;

/** The fields of the document in a search hit, without the ones the search client adds. */
const documentFields = (hit: Record<string, any>): Record<string, any> => {
  // eslint-disable-next-line @typescript-eslint/naming-convention, @typescript-eslint/no-unused-vars
  const { _highlightResult, _snippetResult, __position, ...fields } = hit;
  return fields;
};

/**
 * Convert search hits to camelCase, with the highlighted fields in `formatted`.
 * @param hit A search hit as the search client returns it
 */
export function formatSearchHit(hit: Record<string, any>): HitType {
  const newHit = camelCaseObject(documentFields(hit));
  const highlighted = (field: string) => highlightedValue(hit, field);
  newHit.formatted = {
    displayName: highlighted('display_name'),
    content: {
      htmlContent: highlighted('content.html_content'),
      capaContent: highlighted('content.capa_content'),
    },
    description: highlighted('description'),
    published: {
      displayName: highlighted('published.display_name'),
      description: highlighted('published.description'),
    },
  };
  return newHit;
}

interface FetchSearchParams {
  client: IndexSearchClient;
  searchKeywords: string;
  blockTypesFilter?: string[];
  problemTypesFilter?: string[];
  publishStatusFilter?: PublishStatus[];
  /** The full path of tags that each result MUST have, e.g. ["Difficulty > Hard", "Subject > Math"] */
  tagsFilter?: string[];
  extraFilter?: SearchFilter;
  sort?: SearchSortOption[];
  /** How many results to skip, e.g. if limit=20 then passing offset=20 gets the second page. */
  offset?: number;
  skipBlockTypeFetch?: boolean;
  limit?: number;
}

export async function fetchSearchResults({
  client,
  searchKeywords,
  blockTypesFilter,
  problemTypesFilter,
  publishStatusFilter,
  tagsFilter,
  extraFilter,
  sort,
  offset = 0,
  skipBlockTypeFetch = false,
  limit = 20,
}: FetchSearchParams): Promise<{
  hits: HitType[];
  nextOffset: number | undefined;
  totalHits: number;
  blockTypes: Record<string, number>;
  problemTypes: Record<string, number>;
  publishStatus: Record<string, number>;
}> {
  if (matchesNothing(extraFilter)) {
    return {
      hits: [],
      totalHits: 0,
      blockTypes: {},
      problemTypes: {},
      publishStatus: {},
      nextOffset: undefined,
    };
  }

  const requests: SearchRequest[] = [];

  const tagsFilterBuilt = tagsSearchFilter(tagsFilter);

  // First query is always to get the hits, with all the filters applied.
  const hitsFilter = searchFilter()
    // Block types and problem types are combined with OR
    .or((any) =>
      any.anyOf('block_type', blockTypesFilter ?? []).anyOf('content.problem_types', problemTypesFilter ?? [])
    )
    .and(extraFilter)
    .and(tagsFilterBuilt)
    .when(!!publishStatusFilter?.length, (b) => b.anyOf('publish_status', publishStatusFilter!))
    .build();
  requests.push(client.searchRequest({
    sort: toSearchSort(sort),
    params: {
      query: searchKeywords,
      facetFilters: hitsFilter,
      attributesToHighlight: ['display_name', 'description', 'published'],
      highlightPreTag: HIGHLIGHT_PRE_TAG,
      highlightPostTag: HIGHLIGHT_POST_TAG,
      attributesToSnippet: ['description', 'published'],
      // The offset is always a multiple of the limit: see `nextOffset`.
      page: offset / limit,
      hitsPerPage: limit,
    },
  }));

  // The second query is to get the possible values for the "block types" filter
  if (!skipBlockTypeFetch) {
    requests.push(client.searchRequest({
      params: {
        // We send search keywords so that the search results coincide with the filter counts.
        query: searchKeywords,
        facets: ['block_type', 'content.problem_types', 'publish_status'],
        maxValuesPerFacet: MAX_VALUES_PER_FACET,
        // We exclude the block type filter here so we get all the other available options for it.
        facetFilters: searchFilter().and(extraFilter).and(tagsFilterBuilt).build(),
        hitsPerPage: 0, // We don't need any "hits" for this - just the facet counts
      },
    }));
  }

  const { results } = await client.searchClient.search(requests);
  const [hitsResult, facetsResult] = results;
  return {
    hits: hitsResult.hits.map(formatSearchHit) as ContentHit[],
    totalHits: hitsResult.nbHits,
    blockTypes: facetsResult?.facets?.block_type ?? {},
    problemTypes: facetsResult?.facets?.['content.problem_types'] ?? {},
    publishStatus: facetsResult?.facets?.publish_status ?? {},
    nextOffset: hitsResult.page + 1 < hitsResult.nbPages ? offset + limit : undefined,
  };
}

/**
 * Fetch the block types facet distribution for the search results.
 */
export const fetchBlockTypes = async (
  client: IndexSearchClient,
  extraFilter?: SearchFilter,
): Promise<Record<string, number>> => {
  if (matchesNothing(extraFilter)) {
    return {};
  }

  const { results } = await client.searchClient.search([client.searchRequest({
    params: {
      facets: ['block_type'],
      maxValuesPerFacet: MAX_VALUES_PER_FACET,
      facetFilters: extraFilter,
      hitsPerPage: 0, // We don't need any "hits" for this - just the facet counts
    },
  })]);

  const blockTypeFacet = results[0].facets?.block_type;

  return blockTypeFacet ? camelCaseObject(blockTypeFacet) : {};
};

/** Information about a single tag in the tag tree, as returned by fetchAvailableTagOptions() */
export interface TagEntry {
  tagName: string;
  tagPath: string;
  tagCount: number;
  hasChildren: boolean;
}

/**
 * In the context of a particular search (which may already be filtered to a specific course, specific block types,
 * and/or have a keyword search applied), get the tree of tags that can be used to further filter/refine the search.
 */
export async function fetchAvailableTagOptions({
  client,
  searchKeywords,
  blockTypesFilter,
  extraFilter,
  parentTagPath,
  // Ideally this would include 'tagSearchKeywords' to filter the tag tree by keyword search but that's not possible yet
}: {
  /** The search client of the index to search */
  client: IndexSearchClient;
  /** Overall query string for the search; may be empty */
  searchKeywords: string;
  /** Filter to only include these block types e.g. ["problem", "html"] */
  blockTypesFilter?: string[];
  /** Any other filters to apply, e.g. course ID. */
  extraFilter?: SearchFilter;
  /** Only fetch tags below this parent tag/taxonomy e.g. "Places > North America" */
  parentTagPath?: string;
}): Promise<{ tags: TagEntry[]; mayBeMissingResults: boolean; }> {
  if (matchesNothing(extraFilter)) {
    return { tags: [], mayBeMissingResults: false };
  }

  // Figure out which "facet" (attribute of the documents in the search index) holds the tags at the level we want.
  // e.g. "tags.taxonomy" is the facet/attribute that holds the root tags, and "tags.level0" has its child tags.
  let facetName;
  let depth;
  if (!parentTagPath) {
    facetName = 'tags.taxonomy';
    depth = 0;
  } else {
    depth = parentTagPath.split(TAG_SEP).length;
    facetName = `tags.level${depth - 1}`;
  }
  const facetFilters = searchFilter()
    .and(extraFilter)
    .and(blockTypesSearchFilter(blockTypesFilter))
    .when(!!parentTagPath, (b) => b.eq(tagField(parentTagPath!), parentTagPath!))
    .build();
  const facetValues = async (name: string) => {
    const [result] = await client.searchClient.searchForFacetValues([client.searchRequest({
      params: {
        facetName: name,
        // It's not super clear in the documentation, but facetQuery is basically a "startsWith" query, which is what
        // we need here to return just the tags below the selected parent tag. However, it's a fuzzy query that may
        // match more tags than we want it to, so we have to explicitly post-process and reduce the set of results
        // using an exact match.
        facetQuery: parentTagPath,
        query: searchKeywords,
        facetFilters,
        maxValuesPerFacet: MAX_VALUES_PER_FACET,
      },
    })]);
    return result;
  };

  // As an optimization, start pre-loading the data about "has child tags", if we will need it later.
  // Notice we don't 'await' the result of this request, so it can happen in parallel with the main request that follows
  const maybeHasChildren = depth > 0 && depth < 4; // If depth=0, it definitely has children; we don't support depth > 4
  const nextLevelFacet = `tags.level${depth}`; // This will give the children of the current tags.
  const preloadChildTagsData = maybeHasChildren ? facetValues(nextLevelFacet) : undefined;

  // Now load the facet values. Doing it with this API gives us much more flexibility in loading than if we just
  // requested the facets by passing { facets: ["tags"] } into the main search request; that works fine for loading the
  // root tags but can't load specific child tags like we can using this approach.
  const tags: TagEntry[] = [];
  const { facetHits } = await facetValues(facetName);
  facetHits.forEach(({ value: tagPath, count: tagCount }) => {
    if (!parentTagPath) {
      tags.push({
        tagName: tagPath,
        tagPath,
        tagCount,
        hasChildren: true, // You can't tag something with just a taxonomy, so this definitely has child tags.
      });
    } else {
      const parts = tagPath.split(TAG_SEP);
      const tagName = parts[parts.length - 1];
      if (tagPath === `${parentTagPath}${TAG_SEP}${tagName}`) {
        tags.push({
          tagName,
          tagPath,
          tagCount,
          hasChildren: false, // We'll set this later
        });
      } // Else this is a tag from another taxonomy/parent that was included because this search is "fuzzy". Ignore it.
    }
  });

  // Figure out if [some of] the tags at this level have children:
  if (maybeHasChildren) {
    if (preloadChildTagsData === undefined) { throw new Error('Child tags data unexpectedly not pre-loaded'); }
    // Retrieve the children of the current tags:
    const { facetHits: childFacetHits } = await preloadChildTagsData;
    if (childFacetHits.length >= MAX_VALUES_PER_FACET) {
      // Assume they all have child tags; we can't retrieve more than 100 facet values (per Meilisearch docs) so
      // we can't say for sure on a tag-by-tag basis, but we know that at least some of them have children, so
      // it's a safe bet that most/all of them have children. And it's not a huge problem if we say they have children
      // but they don't.
      // eslint-disable-next-line no-param-reassign
      tags.forEach((t) => {
        t.hasChildren = true;
      });
    } else if (childFacetHits.length > 0) {
      // Some (or maybe all) of these tags have child tags. Let's figure out which ones exactly.
      const tagsWithChildren = new Set<string>();
      childFacetHits.forEach(({ value }) => {
        // Trim the child tag off: 'Places > North America > New York' becomes 'Places > North America'
        const tagPath = value.split(TAG_SEP).slice(0, -1).join(TAG_SEP);
        tagsWithChildren.add(tagPath);
      });
      // eslint-disable-next-line no-param-reassign
      tags.forEach((t) => {
        t.hasChildren = tagsWithChildren.has(t.tagPath);
      });
    }
  }

  // If we hit the limit of facetHits, there are probably even more tags, but there is no API to retrieve
  // them (no pagination etc.), so just tell the user that not all tags could be displayed. This should be pretty rare.
  return { tags, mayBeMissingResults: facetHits.length >= MAX_VALUES_PER_FACET };
}

/**
 * Best-effort search for *all* tags among the search results (with filters applied) that contain the given keyword.
 *
 * Unfortunately there is no good Meilisearch API for this, so we just have to do the best we can. If more than 1,000
 * objects are tagged with matching tags, this will be an incomplete result. For example, if 1,000 XBlocks/components
 * are tagged with "Tag Alpha 1" and 10 XBlocks are tagged with "Tag Alpha 2", a search for "Alpha" may only return
 * ["Tag Alpha 1"] instead of the correct result ["Tag Alpha 1", "Tag Alpha 2"] because we are limited to 1,000 matches,
 * which may all have the same tags.
 */
export async function fetchTagsThatMatchKeyword({
  client,
  blockTypesFilter,
  extraFilter,
  tagSearchKeywords,
}: {
  /** The search client of the index to search */
  client: IndexSearchClient;
  /** Filter to only include these block types e.g. `["problem", "html"]` */
  blockTypesFilter?: string[];
  /** Any other filters to apply to the overall search. */
  extraFilter?: SearchFilter;
  /** Only show taxonomies/tags that match these keywords */
  tagSearchKeywords?: string;
}): Promise<{ mayBeMissingResults: boolean; matches: { tagPath: string; }[]; }> {
  if (!tagSearchKeywords || tagSearchKeywords.trim() === '') {
    // This data isn't needed if there is no tag keyword search. Don't bother making a search query.
    return { matches: [], mayBeMissingResults: false };
  }
  if (matchesNothing(extraFilter)) {
    return { matches: [], mayBeMissingResults: false };
  }

  const limit = 1000; // This is the most results we can retrieve in a single query.

  // We search for any matches of the keyword in the "tags" field, respecting the current filters like block type filter
  // or current course filter. (Unfortunately we cannot also include the overall `searchKeywords` so this will match
  // against more content than it should.)
  const { results: [{ hits }] } = await client.searchClient.search([client.searchRequest({
    params: {
      query: tagSearchKeywords,
      facetFilters: searchFilter().and(extraFilter).and(blockTypesSearchFilter(blockTypesFilter)).build(),
      restrictSearchableAttributes: ['tags.taxonomy', 'tags.level0', 'tags.level1', 'tags.level2', 'tags.level3'],
      attributesToRetrieve: ['tags'],
      attributesToHighlight: [],
      hitsPerPage: limit,
    },
    // TODO: improve this - use 'showMatchesPosition: true' to know exactly which tags match. Previously it didn't
    // provide the detail we need (https://github.com/orgs/meilisearch/discussions/550) but it has now been implemented
    // in newer versions of Meilisearch. See https://github.com/meilisearch/meilisearch/pull/5005 which fixes it.
  })]);

  const tagSearchKeywordsLower = tagSearchKeywords.toLocaleLowerCase();

  const matches = new Set<string>();

  // We have data like this:
  // hits: [
  //   {
  //     tags: {
  //       taxonomy: ["Competency"],
  //       level0: ["Competency > Abilities"],
  //       level1: ["Competency > Abilities > ..."]
  //     }, ...
  //   }, ...
  // ]
  hits.forEach((hit) => {
    Object.values(hit.tags).forEach((tagPathList: string[]) => {
      tagPathList.forEach((tagPath) => {
        if (tagPath.toLocaleLowerCase().includes(tagSearchKeywordsLower)) {
          matches.add(tagPath);
        }
      });
    });
  });

  return { matches: Array.from(matches).map((tagPath) => ({ tagPath })), mayBeMissingResults: hits.length === limit };
}

/**
 * Fetch the blocks that match query
 */
export const fetchContentHits = async (
  client: IndexSearchClient,
  extraFilter?: SearchFilter,
  limit?: number,
  attributesToRetrieve?: string[],
): Promise<{ hits: Record<string, any>[]; }> => {
  if (matchesNothing(extraFilter)) {
    return { hits: [] };
  }

  const { results: [{ hits }] } = await client.searchClient.search([client.searchRequest({
    params: {
      facetFilters: extraFilter,
      hitsPerPage: limit,
      attributesToRetrieve,
      attributesToHighlight: [],
    },
  })]);

  return { hits: hits.map(documentFields) };
};
