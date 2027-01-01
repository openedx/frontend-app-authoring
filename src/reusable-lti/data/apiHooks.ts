import { queryOptions, useQuery } from '@tanstack/react-query';
import { isAxiosError } from 'axios';
import { isConfirmedStudioSessionError, isStudioUnauthorizedError } from '@src/generic/studio-login-redirect';
import { catalogParameters, getReusableConfigurations, isRecord } from './api';
import { CatalogFailure, CatalogQuery } from './types';

export const reusableLtiQueryKeys = {
  all: ['reusableLti'] as const,
  list: (query: CatalogQuery = {}) => [...reusableLtiQueryKeys.all, 'list', catalogParameters(query)] as const,
};

const isDrfDetailError = (data: unknown): boolean => isRecord(data) && typeof data.detail === 'string';

export function catalogFailure(error: unknown, query: CatalogQuery = {}): CatalogFailure {
  // A confirmed missing Studio session is recoverable, not a permission denial.
  if (isConfirmedStudioSessionError(error)) {
    return 'unavailable';
  }

  const response = isAxiosError(error) ? error.response : undefined;
  if (isStudioUnauthorizedError(error) || response?.status === 403) {
    return 'unauthorized';
  }

  if (response?.status === 404) {
    // DRF returns a localized detail message for out-of-range pages.
    if ((query.page ?? 1) > 1 && isDrfDetailError(response.data)) {
      return 'invalidPage';
    }
    return 'unsupported';
  }

  return 'unavailable';
}

export const reusableCatalogOptions = (query: CatalogQuery = {}) =>
  queryOptions({
    queryKey: reusableLtiQueryKeys.list(query),
    queryFn: () => getReusableConfigurations(query),
    staleTime: 60_000,
    retry: false,
  });

export const useReusableCatalog = (query: CatalogQuery = {}) => useQuery(reusableCatalogOptions(query));
