import Cookies from 'universal-cookie';
import moment from 'moment';

import { TIME_FORMAT } from '@src/constants';
import { LAST_EXPORT_COOKIE_NAME, SUCCESS_DATE_FORMAT } from './data/constants';

/**
 * Sets an export-related cookie with the provided information.
 *
 * @param date - Date of export (unix timestamp).
 * @param path - The browser path of the export page, including the site's basename. The page reads the cookie back
 * only there.
 */
export const setExportCookie = (date: number, path: string): void => {
  const cookies = new Cookies();
  cookies.set(LAST_EXPORT_COOKIE_NAME, { date }, { path });
};

/**
 * Formats a Unix timestamp as a formatted success date string.
 *
 * @param {number} unixDate - Unix timestamp to be formatted.
 * @returns {string|null} Formatted success date string, including date and time in UTC, or null if the input is falsy.
 */
export const getFormattedSuccessDate = (unixDate) => {
  const formattedDate = moment(unixDate).utc().format(SUCCESS_DATE_FORMAT);
  const formattedTime = moment(unixDate).utc().format(TIME_FORMAT);
  return unixDate ? ` (${formattedDate} at ${formattedTime} UTC)` : null;
};
