import { getAuthenticatedHttpClient } from '@edx/frontend-platform/auth';
import type { AxiosResponse } from 'axios';

import * as urls from './urls';

export interface ResolveHandlerUrlArgs {
  blockId: string;
  handlerName: string;
  isLibrary: boolean;
}

/**
 * The URL of one of a block's own XBlock handlers.
 *
 * Course blocks have a fixed handler route. Library blocks do not: the server
 * issues their handler URLs, so each one is asked for first. The result is
 * not cached because an issued URL carries a token that expires.
 */
export const resolveHandlerUrl = async ({
  blockId,
  handlerName,
  isLibrary,
}: ResolveHandlerUrlArgs): Promise<string> => {
  if (isLibrary) {
    const { data }: AxiosResponse<{ handler_url: string; }> = await getAuthenticatedHttpClient().get(
      urls.boundHandlerUrl({ blockId, handlerName }),
    );
    return data.handler_url;
  }
  return urls.handlerUrl({ blockId, handlerName });
};
