import { getAuthenticatedHttpClient, getSiteConfig } from '@openedx/frontend-base';

const getApiBaseUrl = () => getSiteConfig().cmsBaseUrl;
export const getDownstreamApiUrl = (downstreamBlockId: string) => (
  `${getApiBaseUrl()}/api/contentstore/v2/downstreams/${downstreamBlockId}`
);

export const unlinkDownstream = async (downstreamBlockId: string): Promise<void> => {
  await getAuthenticatedHttpClient().delete(getDownstreamApiUrl(downstreamBlockId));
};
