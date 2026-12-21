import Cookies from 'universal-cookie';

import { LAST_IMPORT_COOKIE_NAME } from './data/constants';

/**
 * Sets an import-related cookie with the provided information.
 *
 * @param date - Date of import (unix timestamp).
 * @param fileName - File name.
 * @param path - The browser path of the import page, including the site's basename. The page reads the cookie back
 * only there.
 */
export const setImportCookie = (date: number, fileName: string, path: string): void => {
  const cookies = new Cookies();
  cookies.set(LAST_IMPORT_COOKIE_NAME, { date, fileName }, { path });
};
