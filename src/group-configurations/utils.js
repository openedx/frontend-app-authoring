import { getSiteConfig } from '@openedx/frontend-base';
import { Link } from 'react-router-dom';

import { getAuthoringPath, getUnitPagePath } from '@src/paths';
import messages from './messages';

/**
 * Formats the given URL to a unit page URL.
 * @param {string} url - The original part of URL.
 * @returns {string} - The formatted unit page URL.
 */
const formatUrlToUnitPage = (url) => new URL(url, getSiteConfig().cmsBaseUrl).href;

/**
 * Props for a `Hyperlink` to the course outline, a page of this app: a router link.
 * @param {string} courseId - The course the page is about.
 * @returns {object} - Props for a `Hyperlink`.
 */
const getOutlineLinkProps = (courseId) => ({ as: Link, to: getAuthoringPath(`/course/${courseId}`) });

/**
 * Props for a `Hyperlink` to where a group is used. The backend gives that place as a legacy Studio path,
 * `/container/<usage key>`, which legacy Studio just redirects to this app's unit page, so it is a router link to that
 * page. Anything else is linked as given, against the CMS.
 * @param {string} courseId - The course the page is about.
 * @param {string} url - The usage's URL, as the backend gives it.
 * @returns {object} - Props for a `Hyperlink`.
 */
const getUsageLinkProps = (courseId, url) => {
  const unitPagePath = getUnitPagePath(courseId, url);
  if (unitPagePath) {
    return { as: Link, to: unitPagePath };
  }
  return { destination: formatUrlToUnitPage(url) };
};

/**
 * Retrieves a list of group count based on the number of items.
 * @param {Array} items - The array of items to count.
 * @param {function} formatMessage - The function for formatting localized messages.
 * @returns {Array} - List of group count.
 */
const getGroupsCountMessage = (items, formatMessage) => {
  if (!items?.length) {
    return [];
  }

  return [formatMessage(messages.containsGroups, { len: items.length })];
};

/**
 * Retrieves a list of usage count based on the number of items.
 * @param {Array} items - The array of items to count.
 * @param {function} formatMessage - The function for formatting localized messages.
 * @returns {Array} - List of usage count.
 */
const getUsageCountMessage = (items, formatMessage) => {
  if (!items?.length) {
    return [formatMessage(messages.notInUse)];
  }

  return [formatMessage(messages.usedInLocations, { len: items.length })];
};

/**
 * Retrieves a combined list of badge messages based on usage and group information.
 * @param {Array} usage - The array of items indicating usage.
 * @param {Object} group - The group information.
 * @param {boolean} isExperiment - Flag indicating whether it is an experiment group configurations.
 * @param {function} formatMessage - The function for formatting localized messages.
 * @returns {Array} - Combined list of badges.
 */
const getCombinedBadgeList = (usage, group, isExperiment, formatMessage) => [
  ...(isExperiment ? getGroupsCountMessage(group.groups, formatMessage) : []),
  ...getUsageCountMessage(usage, formatMessage),
];

export { formatUrlToUnitPage, getCombinedBadgeList, getOutlineLinkProps, getUsageLinkProps };
