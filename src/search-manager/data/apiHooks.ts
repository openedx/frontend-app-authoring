import React from 'react';
import {
  keepPreviousData,
  skipToken,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { createSearchClient, type IndexSearchClient } from '../core/client';
import type { SearchFilter } from '../core/filters';

import {
  SearchSortOption,
  TAG_SEP,
  fetchAvailableTagOptions,
  fetchSearchResults,
  fetchTagsThatMatchKeyword,
  getContentSearchConfig,
  fetchBlockTypes,
  type PublishStatus,
  type SearchIndexType,
  fetchContentHits,
} from './api';

/**
 * Load the search credential of the course or library index from the CMS (the URL to use, the index name and an API
 * key specific to the current user that allows it to search the content they have permission to view), and build a
 * client from it.
 */
export const useContentSearchConnection = (indexType: SearchIndexType): {
  client?: IndexSearchClient;
  indexName?: string;
  hasConnectionError: boolean;
} => {
  const { data: connectionDetails, isError: hasConnectionError } = useQuery({
    queryKey: ['content_search'],
    queryFn: getContentSearchConfig,
    gcTime: 60 * 60_000, // Even if we're not actively using the search modal, keep it in memory up to an hour
    staleTime: 60 * 60_000, // If cache is up to one hour old, no need to re-fetch
    refetchInterval: 60 * 60_000,
    refetchOnWindowFocus: false, // This doesn't need to be refreshed when the user switches back to this tab.
    refetchOnMount: false,
  });

  const credential = connectionDetails?.[indexType];
  // A new credential (React Query keeps the same object while it doesn't change) gets a new client, so the key is
  // not kept anywhere else.
  const client = React.useMemo(() => (credential ? createSearchClient(credential) : undefined), [credential]);
  const indexName = credential?.indexName;

  // A new key may give access to different content, and the key is not part of the search query keys, so refresh the
  // searches. Not the credential itself (`['content_search']`): the CMS mints a new key on each request.
  const queryClient = useQueryClient();
  const previousCredential = React.useRef(credential);
  React.useEffect(() => {
    const changed = previousCredential.current && previousCredential.current !== credential;
    previousCredential.current = credential;
    if (!changed) {
      return undefined;
    }
    // After this render's effects, so the search queries already have the new client
    const timeout = setTimeout(() => {
      queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] === 'content_search' && query.queryKey.length > 1,
      });
    });
    return () => clearTimeout(timeout);
  }, [credential, queryClient]);

  return { client, indexName, hasConnectionError };
};

export const buildSearchQueryKey = ({
  indexName,
  extraFilter,
  searchKeywords,
  blockTypesFilter,
  problemTypesFilter,
  publishStatusFilter,
  tagsFilter,
  sort,
}: {
  indexName?: string;
  extraFilter?: SearchFilter;
  searchKeywords: string;
  blockTypesFilter: string[];
  problemTypesFilter: string[];
  publishStatusFilter: PublishStatus[];
  tagsFilter: string[];
  sort: SearchSortOption[];
}) => [
  'content_search',
  'results',
  indexName,
  extraFilter,
  searchKeywords,
  blockTypesFilter,
  problemTypesFilter,
  publishStatusFilter,
  tagsFilter,
  sort,
];

/**
 * Get the results of a search
 */
export const useContentSearchResults = ({
  client,
  indexName,
  extraFilter,
  searchKeywords,
  blockTypesFilter = [],
  problemTypesFilter = [],
  publishStatusFilter = [],
  tagsFilter = [],
  sort = [],
  skipBlockTypeFetch = false,
  limit,
  enabled = true,
}: {
  /** The search client of the index */
  client?: IndexSearchClient;
  /** Which search index contains the content data */
  indexName?: string;
  /** Other filters to apply to the search, e.g. course ID */
  extraFilter?: SearchFilter;
  /** The keywords that the user is searching for, if any */
  searchKeywords: string;
  /** Only search for these block types (e.g. `["html", "problem"]`) */
  blockTypesFilter?: string[];
  /** Only search for these problem types (e.g. `["choiceresponse", "multiplechoiceresponse"]`) */
  problemTypesFilter?: string[];
  publishStatusFilter?: PublishStatus[];
  /** Required tags (all must match), e.g. `["Difficulty > Hard", "Subject > Math"]` */
  tagsFilter?: string[];
  /** Sort search results using these options */
  sort?: SearchSortOption[];
  /** If true, don't fetch the block types from the server */
  skipBlockTypeFetch?: boolean;
  /** Limit results */
  limit?: number;
  /** Enable or disable api */
  enabled?: boolean;
}) => {
  const query = useInfiniteQuery({
    enabled: enabled && client !== undefined && indexName !== undefined,
    queryKey: buildSearchQueryKey({
      indexName,
      extraFilter,
      searchKeywords,
      blockTypesFilter,
      problemTypesFilter,
      publishStatusFilter,
      tagsFilter,
      sort,
    }),
    queryFn: ({ pageParam }) => {
      // istanbul ignore if: this should never happen
      if (client === undefined) {
        throw new Error('Required data unexpectedly undefined. Check "enable" condition of useQuery.');
      }
      return fetchSearchResults({
        client,
        extraFilter,
        searchKeywords,
        blockTypesFilter,
        problemTypesFilter,
        publishStatusFilter,
        tagsFilter,
        sort,
        // For infinite pagination of results, we can retrieve additional pages if requested.
        // Note that if there are 20 results per page, the "second page" has offset=20, not 2.
        offset: pageParam,
        skipBlockTypeFetch,
        limit,
      });
    },
    initialPageParam: 0,
    getNextPageParam: (lastPage) => lastPage.nextOffset,
    // Avoid flickering results when user is typing... keep old results until new is available.
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false, // This doesn't need to be refreshed when the user switches back to this tab.
  });

  const pages = query.data?.pages;
  const hits = React.useMemo(
    () => pages?.reduce((allHits, page) => [...allHits, ...page.hits], []) ?? [],
    [pages],
  );

  return {
    hits,
    // The distribution of block type filter options
    blockTypes: pages?.[0]?.blockTypes ?? {},
    problemTypes: pages?.[0]?.problemTypes ?? {},
    publishStatus: pages?.[0]?.publishStatus ?? {},
    status: query.status,
    isPending: query.isPending,
    isError: query.isError,
    error: query.error,
    isFetchingNextPage: query.isFetchingNextPage,
    // Call this to load more pages. We include some "safety" features recommended by the docs: this should never be
    // called while already fetching a page, and parameters (like 'event') should not be passed into fetchNextPage().
    // See https://tanstack.com/query/v4/docs/framework/react/guides/infinite-queries
    fetchNextPage: /* istanbul ignore next */ () => {
      if (!query.isFetching && !query.isFetchingNextPage) {
        // eslint-disable-next-line @typescript-eslint/no-floating-promises
        query.fetchNextPage();
      }
    },
    hasNextPage: query.hasNextPage,
    // The last page has the most accurate count of total hits
    totalHits: pages?.[pages.length - 1]?.totalHits ?? 0,
  };
};

/**
 * Get the available tags that can be used to refine a search, based on the search filters applied so far.
 * Also the user can use a keyword search to find specific tags.
 */
export const useTagFilterOptions = (args: {
  /** The search client of the index */
  client?: IndexSearchClient;
  /** Which index to search */
  indexName?: string;
  /** Overall query string for the search; may be empty */
  searchKeywords: string;
  /** Filter to only include these block types e.g. `["problem", "html"]` */
  blockTypesFilter?: string[];
  /** Any other filters to apply to the overall search. */
  extraFilter?: SearchFilter;
  /** Only show taxonomies/tags that match these keywords */
  tagSearchKeywords?: string;
  /** Only fetch tags below this parent tag/taxonomy e.g. `"Places > North America"` */
  parentTagPath?: string;
}) => {
  const mainQuery = useQuery({
    enabled: args.client !== undefined && args.indexName !== undefined,
    queryKey: [
      'content_search',
      'tag_filter_options',
      args.indexName,
      args.extraFilter,
      args.searchKeywords,
      args.blockTypesFilter,
      args.parentTagPath,
    ],
    queryFn: () => {
      const { client } = args;
      // istanbul ignore if: this should never happen
      if (client === undefined) {
        throw new Error('Required data unexpectedly undefined. Check "enable" condition of useQuery.');
      }
      return fetchAvailableTagOptions({ ...args, client });
    },
    // Avoid flickering results when user is typing... keep old results until new is available.
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false, // This doesn't need to be refreshed when the user switches back to this tab.
  });

  const tagKeywordSearchData = useQuery({
    enabled: args.client !== undefined && args.indexName !== undefined,
    queryKey: [
      'content_search',
      'tags_keyword_search_data',
      args.indexName,
      args.extraFilter,
      args.blockTypesFilter,
      args.tagSearchKeywords,
    ],
    queryFn: () => {
      const { client } = args;
      // istanbul ignore if: this should never happen
      if (client === undefined) {
        throw new Error('Required data unexpectedly undefined. Check "enable" condition of useQuery.');
      }
      return fetchTagsThatMatchKeyword({ ...args, client });
    },
    // Avoid flickering results when user is typing... keep old results until new is available.
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: false, // This doesn't need to be refreshed when the user switches back to this tab.
  });

  const data = React.useMemo(() => {
    if (!args.tagSearchKeywords || !tagKeywordSearchData.data) {
      // If there's no keyword search being used to filter the list of available tags, just use the results of the
      // main query.
      return { tags: mainQuery.data?.tags, mayBeMissingResults: mainQuery.data?.mayBeMissingResults ?? false };
    }
    if (mainQuery.data === undefined) {
      return { tags: undefined, mayBeMissingResults: false };
    }
    // Combine these two queries to filter the list of tags based on the keyword search.
    const tags = mainQuery.data.tags.filter(
      ({ tagPath }) =>
        tagKeywordSearchData.data.matches.some(
          (matchingTag) => matchingTag.tagPath === tagPath || matchingTag.tagPath.startsWith(tagPath + TAG_SEP),
        ),
    );
    return {
      tags,
      mayBeMissingResults: mainQuery.data.mayBeMissingResults || tagKeywordSearchData.data.mayBeMissingResults,
    };
  }, [mainQuery.data, tagKeywordSearchData.data]);

  return { ...mainQuery, data };
};

export const useGetBlockTypes = (extraFilters: SearchFilter, indexType: SearchIndexType, enabled: boolean = true) => {
  const { client, indexName } = useContentSearchConnection(indexType);
  return useQuery({
    enabled: client !== undefined && indexName !== undefined,
    queryKey: [
      'content_search',
      indexName,
      extraFilters,
      'block_types',
    ],
    queryFn: enabled ? () => fetchBlockTypes(client!, extraFilters) : skipToken,
    refetchOnMount: 'always',
  });
};

export const useGetContentHits = (
  extraFilters: SearchFilter,
  indexType: SearchIndexType,
  enabled: boolean = true,
  attributesToRetrieve?: string[],
  limit?: number,
  refetchOnMount?: boolean | 'always',
) => {
  const { client, indexName } = useContentSearchConnection(indexType);
  return useQuery({
    enabled: client !== undefined && indexName !== undefined,
    queryKey: [
      'content_search',
      indexName,
      extraFilters,
    ],
    queryFn: enabled ?
      () =>
        fetchContentHits(
          client!,
          extraFilters,
          limit,
          attributesToRetrieve,
        ) :
      skipToken,
    refetchOnMount,
  });
};
