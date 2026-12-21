import { useCallback } from 'react';
import { PageWrap } from '@openedx/frontend-base';
import {
  Navigate,
  Outlet,
  useNavigate,
  useOutletContext,
  useParams,
} from 'react-router-dom';

import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import type { PagesAndResourcesOutletContext } from '@src/pages-and-resources/PagesAndResources';
import CourseAppSettingsSlot from '@src/slots/CourseAppSettingsSlot';

/** The panels are for users who may change pages and resources. Others are sent back to the page. */
export const EditablePanels = () => {
  const context = useOutletContext<PagesAndResourcesOutletContext>();
  if (!context.isEditable) {
    return <Navigate to={context.redirectUrl} replace />;
  }
  return <Outlet context={context} />;
};

/** A course app's settings, `pages-and-resources/:appId/settings`: the widget in the slot for that course app. */
export const AppSettingsPanel = () => {
  const { redirectUrl } = useOutletContext<PagesAndResourcesOutletContext>();
  const { appId = '' } = useParams();
  const { courseId } = useCourseAuthoringContext();
  const navigate = useNavigate();
  const onClose = useCallback(() => navigate(redirectUrl), [navigate, redirectUrl]);
  return (
    <PageWrap>
      <CourseAppSettingsSlot courseAppId={appId} courseId={courseId} onClose={onClose} />
    </PageWrap>
  );
};
