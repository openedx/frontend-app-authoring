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
 * Where learners read a course's textbook: a page of the LMS, so it is opened in a new window. Built relative to
 * `lmsBaseUrl`, so a path in it is kept, and a trailing slash in it changes nothing.
 */
export const getTextbookPreviewUrl = (courseId: string, textbookIndex: number): string =>
  new URL(
    `courses/${courseId}/pdfbook/${textbookIndex}/`,
    `${getLmsBaseUrl()}/`,
  ).href;
