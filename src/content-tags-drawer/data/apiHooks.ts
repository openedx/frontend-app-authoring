import { useMemo } from 'react';
import {
  useQuery,
  useQueries,
  useMutation,
  useQueryClient,
  skipToken,
} from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { authoringKey } from '@src/queryClient';
import { TagData, TagListData } from '@src/taxonomy/data/types';
import {
  getTaxonomyTagsData,
  getContentTaxonomyTagsData,
  getContentData,
  updateContentTaxonomyTags,
  getContentTaxonomyTagsCount,
} from './api';
import {
  libraryAuthoringQueryKeys,
  libraryQueryPredicate,
  xblockQueryKeys,
} from '@src/library-authoring/data/apiHooks';
import { getCmsOrigin } from '@src/generic/hooks';
import { getLibraryId } from '@src/generic/key-utils';
import type { UpdateTagsData } from './types';

export const contentTagsQueryKeys = {
  all: authoringKey('contentTags'),
  taxonomyTags: (taxonomyId: number, parentTag: string | null, page: number, searchTerm: string) => [
    ...contentTagsQueryKeys.all,
    'taxonomyTags',
    taxonomyId,
    parentTag,
    page,
    searchTerm,
  ],
  contentTaxonomyTags: (contentId: string) => [
    ...contentTagsQueryKeys.all,
    'contentTaxonomyTags',
    contentId,
  ],
  contentData: (contentId?: string) => [
    ...contentTagsQueryKeys.all,
    'contentData',
    contentId,
  ],
  contentTagsCount: (contentPattern: string) => [
    ...contentTagsQueryKeys.all,
    'contentTagsCount',
    contentPattern,
  ],
};

/**
 * Builds the query to get the taxonomy tags
 */
export const useTaxonomyTagsData = (
  /** The id of the taxonomy to fetch tags for */
  taxonomyId: number,
  /** The tag whose children we're loading, if any */
  parentTag: string | null = null,
  /** How many pages of tags to load at this level */
  numPages = 1,
  /** The term passed in to perform search on tags */
  searchTerm = '',
) => {
  const queryClient = useQueryClient();

  const queryFn = async ({ queryKey }) => {
    // FIXME: index 4 is `parentTag`, not `page` (index 5). The same element `master` reads (index 3 there, before
    // the app ID prefix), so the behavior is unchanged.
    const page = queryKey[4];
    return getTaxonomyTagsData(taxonomyId, { parentTag: parentTag || '', searchTerm, page });
  };

  const queries: { queryKey: any[]; queryFn: typeof queryFn; staleTime: number; }[] = [];
  for (let page = 1; page <= numPages; page++) {
    queries.push(
      {
        queryKey: contentTagsQueryKeys.taxonomyTags(taxonomyId, parentTag, page, searchTerm),
        queryFn,
        staleTime: Infinity,
      },
    );
  }

  const dataPages = useQueries({ queries });

  const totalPages = dataPages[0]?.data?.numPages || 1;
  const hasMorePages = numPages < totalPages;

  const tagPages = useMemo(() => {
    // Pre-load desendants if possible
    const preLoadedData = new Map();

    const newTags = dataPages.map(result => {
      const simplifiedTagsList: TagData[] = [];

      result.data?.results?.forEach((tag) => {
        if (tag.parentValue === parentTag) {
          simplifiedTagsList.push(tag);
        } else if (!preLoadedData.has(tag.parentValue)) {
          preLoadedData.set(tag.parentValue, [tag]);
        } else {
          preLoadedData.get(tag.parentValue).push(tag);
        }
      });

      return { ...result, data: simplifiedTagsList };
    });

    // Store the pre-loaded descendants into the query cache:
    preLoadedData.forEach((tags, parentValue) => {
      const queryKey = contentTagsQueryKeys.taxonomyTags(taxonomyId, parentValue, 1, searchTerm);
      const cachedData: TagListData = {
        next: '',
        previous: '',
        count: tags.length,
        numPages: 1,
        currentPage: 1,
        start: 0,
        results: tags,
      };
      queryClient.setQueryData(queryKey, cachedData);
    });

    return newTags;
  }, [dataPages]);

  const flatTagPages = {
    isLoading: tagPages.some(page => page.isLoading),
    isError: tagPages.some(page => page.isError),
    isSuccess: tagPages.every(page => page.isSuccess),
    data: tagPages.flatMap(page => page.data),
  };

  return { hasMorePages, tagPages: flatTagPages };
};

/**
 * Builds the query to get the taxonomy tags applied to the content object
 * @param contentId The ID of the content object to fetch the applied tags for (e.g. an XBlock usage key)
 */
export const useContentTaxonomyTagsData = (contentId: string) => (
  useQuery({
    queryKey: contentTagsQueryKeys.contentTaxonomyTags(contentId),
    queryFn: () => getContentTaxonomyTagsData(contentId),
  })
);

/**
 * Builds the query to get meta data about the content object
 * @param contentId The id of the content object
 * @param enabled Flag to enable/disable the query
 */
export const useContentData = (contentId?: string, enabled: boolean = true) => (
  useQuery({
    queryKey: contentTagsQueryKeys.contentData(contentId),
    queryFn: (enabled && contentId) ? () => getContentData(contentId) : skipToken,
  })
);

/**
 * Builds the mutation to update the tags applied to the content object
 * @param contentId The id of the content object to update tags for
 */
export const useContentTaxonomyTagsUpdater = (contentId: string) => {
  const queryClient = useQueryClient();
  const unitIframe = window.frames['xblock-iframe'];
  const { containerId } = useParams();

  return useMutation({
    mutationFn: ({ tagsData }: { tagsData: UpdateTagsData[]; }) => (
      updateContentTaxonomyTags(contentId, tagsData)
    ),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: contentTagsQueryKeys.contentTaxonomyTags(contentId) });
      /// Invalidate query with pattern on course outline
      let contentPattern;
      if (contentId.includes('course-v1')) {
        contentPattern = contentId;
      } else {
        contentPattern = contentId.replace(/\+type@.*$/, '*');
      }
      queryClient.invalidateQueries({ queryKey: contentTagsQueryKeys.contentTagsCount(contentPattern) });
      if (contentId.startsWith('lb:') || contentId.startsWith('lib-collection:') || contentId.startsWith('lct:')) {
        // Obtain library id from contentId
        const libraryId = getLibraryId(contentId);
        // Invalidate component metadata to update tags count
        queryClient.invalidateQueries({ queryKey: xblockQueryKeys.componentMetadata(contentId) });
        // Invalidate content search to update tags count
        queryClient.invalidateQueries({
          queryKey: authoringKey('content_search'),
          predicate: (query) => libraryQueryPredicate(query, libraryId),
        });
        // If the tags for an item were edited from a container page (Unit, Subsection, Section),
        // invalidate children query to fetch count again.
        if (containerId) {
          queryClient.invalidateQueries({ queryKey: libraryAuthoringQueryKeys.containerChildren(containerId) });
        }
      }
    },
    onSuccess: () => {
      // This app's own pages refresh their tags and counts through the queries invalidated above. What still needs
      // to be told is legacy Studio's markup: the blocks inside the unit page's iframe, which show each block's tags
      // and tag count, and a legacy Studio page that frames the drawer (`window.top`). Only when the drawer is framed:
      // otherwise `window.top` is this page, at another origin than the CMS's, and the browser would refuse the
      // message. See `../README.md`.
      const recipients = [unitIframe, window.top !== window ? window.top : null].filter((w): w is Window => !!w);
      if (recipients.length === 0) {
        return;
      }
      const targetOrigin = getCmsOrigin();
      const sendToLegacyStudio = (message: { type: string; data: object; }) => {
        recipients.forEach((recipient) => recipient.postMessage(message, targetOrigin));
      };

      // Sends content tags.
      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      getContentTaxonomyTagsData(contentId).then((data) => {
        sendToLegacyStudio({ type: 'authoring.events.tags.updated', data: { contentId, ...data } });
      });

      // Sends tags count.
      // eslint-disable-next-line @typescript-eslint/no-floating-promises
      getContentTaxonomyTagsCount(contentId).then((count) => {
        sendToLegacyStudio({ type: 'authoring.events.tags.count.updated', data: { contentId, count } });
      });
    },
  });
};
