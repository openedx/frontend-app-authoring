import { getSiteConfig } from '@openedx/frontend-base';
import { isEmpty } from 'lodash';

/**
 * Generate the string for the page <title>
 * @param {string} courseOrSectionName The name of the course, or the section of the MFE that the user is in currently
 * @param {string} pageName The name of the current page
 * @returns {string} The combined title
 */
const getPageHeadTitle = (courseOrSectionName, pageName) => {
  if (isEmpty(courseOrSectionName)) {
    return `${pageName} | ${getSiteConfig().siteName}`;
  }
  return `${pageName} | ${courseOrSectionName} | ${getSiteConfig().siteName}`;
};

export default getPageHeadTitle;
