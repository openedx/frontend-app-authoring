import { useQuery } from '@tanstack/react-query';
import { useEditorContext } from '@src/editors/EditorContext';
import { camelizeKeys } from '@src/editors/utils';
import { getAuthenticatedHttpClient } from '@openedx/frontend-base';
import type { AxiosResponse } from 'axios';
import { resolveHandlerUrl } from '@src/editors/data/services/cms/handlerUrl';
import { authoringKey } from '@src/queryClient';

interface UseBlockDataParams<T> {
  blockId: string;
  uniqueId: string;
  handlerName: string;
  defaultData: T;
}

export const immediate = <T>(val: T) =>
  new Promise((resolve) => {
    resolve(val);
  });

// Unique ID required due to intractable race conditions. See ./contexts.tsx file.
export const useBlockHandlerData = <T>({
  blockId,
  uniqueId,
  handlerName,
  defaultData,
}: UseBlockDataParams<T>) => {
  const { isLibrary } = useEditorContext();
  const client = getAuthenticatedHttpClient();
  return useQuery<T>({
    queryKey: authoringKey('blockHandlerData', blockId, uniqueId, handlerName),
    staleTime: Infinity,
    queryFn: async ({ signal }) => {
      if (!blockId) {
        // No blockId is set yet, so there's nothing to fetch.
        return immediate(defaultData);
      }
      return client.get(
        await resolveHandlerUrl({
          blockId,
          handlerName,
          isLibrary,
        }),
        { cancelSource: signal },
      ).then((res: AxiosResponse<unknown>) => camelizeKeys(res.data) as T);
    },
  });
};
