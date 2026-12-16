import { useQuery } from '@tanstack/react-query';

import { authoringKey } from '@src/queryClient';
import * as api from './api';

/**
 * Hook to fetch all help urls
 */
export const useAllHelpUrls = () => (
  useQuery({
    queryKey: authoringKey('helpURLs'),
    queryFn: api.getHelpUrls,
  })
);
