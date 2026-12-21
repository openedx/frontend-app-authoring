import { Link } from 'react-router-dom';

import { getUnitPagePath } from '@src/paths';
import { getCmsUrl } from '@src/urls';

export type UsageLinkProps = { as: typeof Link; to: string; } | { destination: string; };

/**
 * Props for a `Hyperlink` to where a file or video is used. The backend gives a legacy Studio path,
 * `/container/<unit usage key>#<block usage key>`, which legacy Studio redirects to this app's unit page. So that path
 * becomes a router link to the unit page, with the block kept in the hash. Any other URL, or any URL when there is no
 * `courseId`, is linked as given, against the CMS.
 */
export const getUsageLinkProps = (courseId: string | undefined, url: string): UsageLinkProps => {
  const unitPagePath = getUnitPagePath(courseId, url);
  if (unitPagePath) {
    return { as: Link, to: unitPagePath };
  }
  return { destination: getCmsUrl(url) };
};
