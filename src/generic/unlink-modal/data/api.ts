import { getAuthenticatedHttpClient } from '@openedx/frontend-base';

import { getCmsBaseUrl } from '@src/urls';

export const getDownstreamApiUrl = (downstreamBlockId: string) => (
  `${getCmsBaseUrl()}/api/contentstore/v2/downstreams/${downstreamBlockId}`
);

export const unlinkDownstream = async (downstreamBlockId: string): Promise<void> => {
  await getAuthenticatedHttpClient().delete(getDownstreamApiUrl(downstreamBlockId));
};
