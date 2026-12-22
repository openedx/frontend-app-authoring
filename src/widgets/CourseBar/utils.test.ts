import { parseCourseKey } from './utils';

describe('parseCourseKey', () => {
  it('returns the org, number and run of a course key', () => {
    expect(parseCourseKey('course-v1:OrgX+CS101+2026_T1')).toEqual({ org: 'OrgX', number: 'CS101', run: '2026_T1' });
  });

  it('returns empty parts for anything else', () => {
    expect(parseCourseKey('lib:OrgX:lib1')).toEqual({ org: '', number: '', run: '' });
    expect(parseCourseKey('course-v1:OrgX+CS101')).toEqual({ org: '', number: '', run: '' });
  });
});
