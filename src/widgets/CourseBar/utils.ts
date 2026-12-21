/** A course key's parts: `course-v1:Org+Number+Run`. */
export interface CourseKeyParts {
  org: string;
  number: string;
  run: string;
}

/**
 * Splits a course key into its org, number and run, or gives empty strings if `courseId` is not a course key. The
 * course details API returns the org and number but not the run, so the run comes from here.
 */
export const parseCourseKey = (courseId: string): CourseKeyParts => {
  const [, org = '', number = '', run = ''] = /^course-v1:([^+]+)\+([^+]+)\+([^+]+)$/.exec(courseId) ?? [];
  return { org, number, run };
};
