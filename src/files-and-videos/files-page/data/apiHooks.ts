import { useCallback, useEffect } from 'react';
import {
  type InfiniteData,
  type QueryClient,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import type { AxiosError } from 'axios';

import {
  addAsset,
  ASSETS_PAGE_SIZE,
  checkFileUploads,
  deleteAsset,
  getAssets,
  getAssetUsagePaths,
  getDownload,
  updateLockStatus,
  type AssetUsageLocation,
  type DownloadRow,
} from './api';
import {
  getUploadConflicts,
  updateFileValues,
  type UpdatedFile,
  type UploadConflict,
} from './utils';

export type CourseAsset = UpdatedFile;

interface CourseAssetsPage {
  assets: CourseAsset[];
  totalCount: number;
}

type CourseAssetsData = InfiniteData<CourseAssetsPage, number>;

export const courseFilesQueryKeys = {
  all: ['courseFiles'] as const,
  course: (courseId: string) => [...courseFilesQueryKeys.all, courseId] as const,
  list: (courseId: string) => [...courseFilesQueryKeys.course(courseId), 'list'] as const,
  usagePaths: (courseId: string, assetId: string) =>
    [...courseFilesQueryKeys.course(courseId), 'usagePaths', assetId] as const,
};

/** Flattens the loaded pages into one list, dropping any asset a later page repeats. */
const selectAssets = (data: CourseAssetsData): CourseAsset[] => {
  const seen = new Set<string>();
  const assets: CourseAsset[] = [];
  data.pages.forEach(page => {
    page.assets.forEach(asset => {
      if (!seen.has(asset.id)) {
        seen.add(asset.id);
        assets.push(asset);
      }
    });
  });
  return assets;
};

const useCourseAssetsQuery = (courseId: string, refetchOnMount: boolean | 'always') =>
  useInfiniteQuery({
    queryKey: courseFilesQueryKeys.list(courseId),
    queryFn: async ({ pageParam }): Promise<CourseAssetsPage> => {
      const { assets, totalCount } = await getAssets(courseId, pageParam);
      return { assets: updateFileValues(assets), totalCount };
    },
    initialPageParam: 0,
    // Only the first page is sure to carry the total count.
    getNextPageParam: (_lastPage, allPages, lastPageParam) => (
      (lastPageParam + 1) * ASSETS_PAGE_SIZE < allPages[0].totalCount ? lastPageParam + 1 : undefined
    ),
    select: selectAssets,
    enabled: Boolean(courseId),
    refetchOnMount,
  });

/**
 * The course's files, as one flat list of the pages loaded so far.
 *
 * It does not load any page by itself: `useLoadAllCourseAssets()`, which the Files page calls, does that.
 */
export const useCourseAssets = (courseId: string) => useCourseAssetsQuery(courseId, true);

/**
 * The course's files, for the page that shows them.
 *
 * Files can be added or changed elsewhere (in the editors, for instance), so the list is fetched
 * again every time this mounts. Once the first page is in, the remaining pages are fetched one by
 * one until all of them are loaded or one fails.
 */
export const useLoadAllCourseAssets = (courseId: string) => {
  const query = useCourseAssetsQuery(courseId, 'always');
  const {
    hasNextPage,
    isFetching,
    isFetchNextPageError,
    fetchNextPage,
  } = query;

  useEffect(() => {
    // Wait for any fetch in progress: asking for the next page in the middle of a refetch would cancel it.
    if (hasNextPage && !isFetching && !isFetchNextPageError) {
      // A failure shows up as `isFetchNextPageError`.
      void fetchNextPage();
    }
  }, [hasNextPage, isFetching, isFetchNextPageError, fetchNextPage]);

  return query;
};

/**
 * Changes the cached list of files in place.
 *
 * The mutations below do this instead of invalidating the list: fetching every page again after
 * each file is uploaded, deleted or locked would be slow for large courses, and the Files page
 * fetches the list again every time it is opened anyway.
 */
const updateCachedAssets = (
  queryClient: QueryClient,
  courseId: string,
  update: (data: CourseAssetsData) => CourseAssetsData,
) => {
  queryClient.setQueryData<CourseAssetsData>(
    courseFilesQueryKeys.list(courseId),
    (data) => (data ? update(data) : data),
  );
};

const mapCachedAssets = (data: CourseAssetsData, map: (assets: CourseAsset[]) => CourseAsset[]): CourseAssetsData => ({
  ...data,
  pages: data.pages.map(page => ({ ...page, assets: map(page.assets) })),
});

/**
 * Where a file is used in the course.
 *
 * What it fetches is also written into the cached list of files, so the file keeps its fresh usage
 * (and its active or inactive status) after the user moves on to another file.
 *
 * Use `useInvalidateAssetUsagePaths()` to fetch it again: the Files page does that every time it
 * shows a file's details.
 */
export const useAssetUsagePaths = (courseId: string, assetId?: string) => {
  const queryClient = useQueryClient();
  return useQuery<AssetUsageLocation[], AxiosError>({
    queryKey: courseFilesQueryKeys.usagePaths(courseId, assetId ?? ''),
    queryFn: async () => {
      const usageLocations = await getAssetUsagePaths({ courseId, assetId: assetId! });
      const activeStatus = usageLocations.length > 0 ? 'active' : 'inactive';
      updateCachedAssets(
        queryClient,
        courseId,
        (data) =>
          mapCachedAssets(
            data,
            assets => assets.map(asset => (asset.id === assetId ? { ...asset, usageLocations, activeStatus } : asset)),
          ),
      );
      return usageLocations;
    },
    enabled: Boolean(courseId) && Boolean(assetId),
  });
};

export const useInvalidateAssetUsagePaths = (courseId: string) => {
  const queryClient = useQueryClient();
  return useCallback(
    (assetId: string) =>
      queryClient.invalidateQueries({ queryKey: courseFilesQueryKeys.usagePaths(courseId, assetId) }),
    [queryClient, courseId],
  );
};

/**
 * Finds out which of the given files would replace another file if they were uploaded.
 * @returns the files that would, and the list of files that would not
 */
export const useCheckUploadConflicts = (courseId: string) =>
  useMutation<[UploadConflict[], File[]], AxiosError, File[]>({
    mutationFn: async (files) => {
      // Note: conflicts may not be correctly detected if a file name contains "double quotes" (allowed on
      // macOS and Linux), because we're calling this API via JSON, but later uploading the file via multipart
      // upload, and the multipart escaping of double quotes isn't reversed on the server. This case is
      // considered too rare to worry about.
      const checks = await checkFileUploads(courseId, files.map(file => file.name));
      return getUploadConflicts(files, checks);
    },
  });

/**
 * Uploads one file. A new file goes at the top of the list; a file that replaces an existing
 * one takes its place.
 */
export const useAddCourseAsset = (courseId: string) => {
  const queryClient = useQueryClient();
  return useMutation<CourseAsset, AxiosError<{ error?: string; }>, File>({
    mutationFn: async (file) => {
      const { asset } = await addAsset(courseId, file);
      const [parsedAsset] = updateFileValues([asset]);
      return parsedAsset;
    },
    onSuccess: (asset) => {
      updateCachedAssets(queryClient, courseId, (data) => {
        const exists = data.pages.some(page => page.assets.some(({ id }) => id === asset.id));
        if (exists) {
          return mapCachedAssets(data, assets => assets.map(item => (item.id === asset.id ? asset : item)));
        }
        return {
          ...data,
          pages: data.pages.map((page, index) => (index === 0 ? { ...page, assets: [asset, ...page.assets] } : page)),
        };
      });
    },
  });
};

export const useDeleteCourseAsset = (courseId: string) => {
  const queryClient = useQueryClient();
  return useMutation<void, AxiosError, string>({
    mutationFn: (assetId) => deleteAsset(courseId, assetId),
    onSuccess: (_data, assetId) => {
      updateCachedAssets(
        queryClient,
        courseId,
        (data) => mapCachedAssets(data, assets => assets.filter(({ id }) => id !== assetId)),
      );
    },
  });
};

export const useUpdateCourseAssetLock = (courseId: string) => {
  const queryClient = useQueryClient();
  return useMutation<unknown, AxiosError, { assetId: string; locked: boolean; }>({
    mutationFn: ({ assetId, locked }) => updateLockStatus({ assetId, courseId, locked }),
    onSuccess: (_data, { assetId, locked }) => {
      const lockStatus = locked ? 'locked' : 'public';
      updateCachedAssets(
        queryClient,
        courseId,
        (data) =>
          mapCachedAssets(
            data,
            assets => assets.map(asset => (asset.id === assetId ? { ...asset, locked, lockStatus } : asset)),
          ),
      );
    },
  });
};

/**
 * Downloads the given files.
 * @returns the error messages for the files that could not be downloaded
 */
export const useDownloadCourseAssets = (courseId: string) =>
  useMutation<string[], Error, DownloadRow[]>({
    mutationFn: (rows) => getDownload(rows, courseId),
  });
