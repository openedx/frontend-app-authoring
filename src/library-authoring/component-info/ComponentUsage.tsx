import { type ReactNode, useMemo } from 'react';

import { FormattedMessage } from '@openedx/frontend-base';
import { Collapsible, Hyperlink, Stack } from '@openedx/paragon';
import { useHref } from 'react-router-dom';

import { useEntityLinks } from '@src/course-libraries/data/apiHooks';
import AlertError from '@src/generic/alert-error';
import Loading from '@src/generic/Loading';
import { getAuthoringPath } from '@src/paths';

import messages from './messages';
import { useContentFromSearchIndex } from '../data/apiHooks';

interface ComponentUsageProps {
  usageKey: string;
}

type ComponentUsageTree = Record<string, {
  key: string;
  contextName: string;
  links: {
    [usageKey: string]: {
      displayName: string;
      path: string;
    };
  };
}>;

/**
 * The router path of the course page that shows the container `usageKey`. Legacy Studio's `/container/<key>` only
 * redirects there, so the link goes straight to it.
 */
const getContainerPath = (courseId: string, usageKey: string) => (
  getAuthoringPath(`/course/${courseId}/container/${usageKey}`)
);

/** Links to a page of this app in a new tab, through a plain anchor whose href has the router's basename. */
const NewTabLink = ({ path, children }: { path: string; children: ReactNode; }) => (
  <Hyperlink destination={useHref(path)} target="_blank">
    {children}
  </Hyperlink>
);

export const ComponentUsage = ({ usageKey }: ComponentUsageProps) => {
  const {
    data: dataDownstreamLinks,
    isError: isErrorDownstreamLinks,
    error: errorDownstreamLinks,
    isPending: isPendingDownstreamLinks,
  } = useEntityLinks({ upstreamKey: usageKey, contentType: 'components' });

  const downstreamKeys = useMemo(
    () => dataDownstreamLinks?.map(link => link.downstreamUsageKey) || [],
    [dataDownstreamLinks],
  );

  const {
    hits: downstreamHits,
    isError: isErrorIndexDocuments,
    error: errorIndexDocuments,
    isPending: isPendingIndexDocuments,
  } = useContentFromSearchIndex(downstreamKeys, 'course');

  if (isErrorDownstreamLinks || isErrorIndexDocuments) {
    return <AlertError error={errorDownstreamLinks || errorIndexDocuments} />;
  }

  if (isPendingDownstreamLinks || (isPendingIndexDocuments && !!downstreamKeys.length)) {
    return <Loading />;
  }

  if (!downstreamKeys.length || !downstreamHits) {
    return <FormattedMessage {...messages.detailsTabUsageEmpty} />;
  }

  const componentUsage = downstreamHits.reduce<ComponentUsageTree>((acc, hit) => {
    const link = hit.breadcrumbs.at(-1) as { displayName: string; usageKey: string; };
    // istanbul ignore if: this should never happen. it is a type guard for the breadcrumb last item
    if (!link?.usageKey) {
      return acc;
    }

    const linkData = {
      displayName: link.displayName,
      path: getContainerPath(hit.contextKey, link.usageKey),
    };

    if (hit.contextKey in acc) {
      if (!(link.usageKey in acc[hit.contextKey].links)) {
        acc[hit.contextKey].links[link.usageKey] = linkData;
        return acc;
      }
    } else {
      acc[hit.contextKey] = {
        key: hit.contextKey,
        contextName: hit.breadcrumbs[0].displayName,
        links: {
          [link.usageKey]: linkData,
        },
      };
    }
    return acc;
  }, {});

  const componentUsageList = Object.values(componentUsage);

  return (
    <>
      {componentUsageList.map((context) => (
        <Collapsible key={context.key} title={context.contextName} styling="basic">
          <Stack>
            {Object.keys(context.links).map((downstreamUsageKey: string) => (
              <NewTabLink key={downstreamUsageKey} path={context.links[downstreamUsageKey].path}>
                {context.links[downstreamUsageKey].displayName}
              </NewTabLink>
            ))}
          </Stack>
        </Collapsible>
      ))}
    </>
  );
};
