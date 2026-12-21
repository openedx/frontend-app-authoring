import { useIntl } from '@openedx/frontend-base';
import { useParams } from 'react-router-dom';

import AuthoringWidgetProviders from '@src/AuthoringWidgetProviders';
import { useCourseDetails } from '@src/data/apiHooks';
import { RequestStatus } from '@src/data/constants';
import { ContextBar, ContextBarIdentity } from '@src/generic/context-bar';
import { getAuthoringPath } from '@src/paths';
import { useStudioHomeData } from '@src/studio-home/data/apiHooks';

import messages from './messages';
import CourseBarMenusSlot from './slots/CourseBarMenusSlot';
import { parseCourseKey } from './utils';

// The menus the bar adds to its menus slot, loaded with it.
export { default as CourseBarContentMenuSlot } from './slots/CourseBarContentMenuSlot';
export { default as CourseBarSettingsMenuSlot } from './slots/CourseBarSettingsMenuSlot';
export { default as CourseBarToolsMenuSlot } from './slots/CourseBarToolsMenuSlot';

const CourseBarContent = ({ courseId }: { courseId: string; }) => {
  const intl = useIntl();

  // Start loading the Studio home data while the course details load, because the menus and the outline read some of
  // its flags. It reloads each time the bar mounts, so the flags stay current and a failed load is retried. Other
  // readers share this query, so they add no requests.
  useStudioHomeData({ reloadOnMount: true });

  // The course pages make the same query, so this one shares their cache.
  const { data: courseDetails, status } = useCourseDetails(courseId);
  if (status === RequestStatus.NOT_FOUND) {
    // The page itself shows that the course does not exist.
    return null;
  }

  const isLoading = status === RequestStatus.IN_PROGRESS || status === RequestStatus.PENDING;
  // Org and number come from the course details, falling back to the course key. The run always comes from the key,
  // because the API does not return it.
  const key = parseCourseKey(courseId);
  const keyLine = [courseDetails?.org || key.org, courseDetails?.number || key.number, key.run]
    .filter(Boolean)
    .join(' ');

  return (
    <ContextBar
      context="course"
      label={intl.formatMessage(messages.label)}
      identity={isLoading ? null : (
        <ContextBarIdentity
          to={getAuthoringPath(`/course/${courseId}`)}
          keyLine={keyLine}
          title={courseDetails?.name ?? ''}
          ariaLabel={intl.formatMessage(messages['header.label.courseOutline'])}
        />
      )}
      menus={<CourseBarMenusSlot courseId={courseId} />}
    />
  );
};

/** The course bar: the course being edited, and its menus. On every course page but the editors. */
export const CourseBar = () => {
  const { courseId } = useParams();
  if (!courseId) {
    return null;
  }
  return (
    <AuthoringWidgetProviders>
      <CourseBarContent courseId={courseId} />
    </AuthoringWidgetProviders>
  );
};
