import { getLmsBaseUrl } from '@src/urls';

export interface TextbookFromValues {
  id?: string;
  chapters: {
    title: string;
    url: string;
  }[];
  tab_title?: string;
}

/**
 * Get textbook form initial values
 */
export const getTextbookFormInitialValues = (
  isEditForm: boolean = false,
  textbook: TextbookFromValues = {
    chapters: [],
  },
): TextbookFromValues => (isEditForm
  ? textbook
  : {
    tab_title: '',
    chapters: [
      {
        title: '',
        url: '',
      },
    ],
  });

/**
 * The LMS page where learners read a course's textbook. It is outside the site, so it opens in a new window. The URL
 * is built relative to `lmsBaseUrl`, which keeps any path in `lmsBaseUrl` and ignores a trailing slash on it.
 */
export const getTextbookPreviewUrl = (courseId: string, textbookIndex: number): string =>
  new URL(
    `courses/${courseId}/pdfbook/${textbookIndex}/`,
    `${getLmsBaseUrl()}/`,
  ).href;
