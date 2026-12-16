import { camelCaseObject, getAuthenticatedHttpClient, getSiteConfig } from '@openedx/frontend-base';
import { useQueryClient, useMutation } from '@tanstack/react-query';

const getApiBaseUrl = () => getSiteConfig().cmsBaseUrl;

export const getManageOrgsApiUrl = (taxonomyId: number): string =>
  new URL(
    `api/content_tagging/v1/taxonomies/${taxonomyId}/orgs/`,
    getApiBaseUrl(),
  ).href;

/**
 * Build the mutation to assign organizations to a taxonomy.
 */
export const useManageOrgs = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ taxonomyId, orgs, allOrgs }: { taxonomyId: number; orgs?: string[]; allOrgs: boolean; }) => {
      const { data } = await getAuthenticatedHttpClient().put(
        getManageOrgsApiUrl(taxonomyId),
        {
          all_orgs: allOrgs,
          orgs: allOrgs ? undefined : orgs,
        },
      );

      return camelCaseObject(data);
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['taxonomyList'],
      });
      queryClient.invalidateQueries({
        queryKey: ['taxonomyDetail', variables.taxonomyId],
      });
    },
  });
};
