import { camelCaseObject, getAuthenticatedHttpClient } from '@openedx/frontend-base';
import { useQueryClient, useMutation } from '@tanstack/react-query';

import { authoringKey } from '@src/queryClient';
import { getCmsUrl } from '@src/urls';

export const getManageOrgsApiUrl = (taxonomyId: number): string =>
  getCmsUrl(`api/content_tagging/v1/taxonomies/${taxonomyId}/orgs/`);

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
      // FIXME: no query has either key (`taxonomyQueryKeys` builds them), so neither call invalidates anything.
      queryClient.invalidateQueries({
        queryKey: authoringKey('taxonomyList'),
      });
      queryClient.invalidateQueries({
        queryKey: authoringKey('taxonomyDetail', variables.taxonomyId),
      });
    },
  });
};
