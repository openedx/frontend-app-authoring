/** A course key's parts: `course-v1:Org+Number+Run`. */
export interface CourseKeyParts {
  org: string;
  number: string;
  run: string;
}

/**
 * The org, number and run in a course key, or empty strings where the key is not one. The course details API gives
 * the org and number (as the course displays them) but not the run, so the run comes from here.
 */
export const parseCourseKey = (courseId: string): CourseKeyParts => {
  const [, org = '', number = '', run = ''] = /^course-v1:([^+]+)\+([^+]+)\+([^+]+)$/.exec(courseId) ?? [];
  return { org, number, run };
};
