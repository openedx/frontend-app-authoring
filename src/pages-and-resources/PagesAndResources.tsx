import {
  Routes,
  Route,
  Navigate,
  Outlet,
} from 'react-router-dom';
import { Helmet } from 'react-helmet';

import { useIntl, PageWrap } from '@openedx/frontend-base';
import { getConfig } from '@edx/frontend-platform';
import { Button, Hyperlink } from '@openedx/paragon';
import PermissionDeniedAlert from '@src/generic/PermissionDeniedAlert';
import getPageHeadTitle from '@src/generic/utils';
import { AdditionalCoursePluginSlot } from '@src/plugin-slots/AdditionalCoursePluginSlot';
import { AdditionalCourseContentPluginSlot } from '@src/plugin-slots/AdditionalCourseContentPluginSlot';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import { useSortedCourseApps } from '@src/data/apiHooks';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { getPagesAndResourcesPermissions } from '@src/authz/permissionHelpers';
import messages from './messages';

import DiscussionsSettings from './discussions';
import PageGrid from './pages/PageGrid';
import PagesAndResourcesProvider from './PagesAndResourcesProvider';
import { getAuthoringConfig } from '@src/config';
import SettingsComponent from './SettingsComponent';

const PagesAndResources = () => {
  const intl = useIntl();
  const { courseId, courseDetails } = useCourseAuthoringContext();
  const { courseApps, courseAppsStatus, courseAppsError } = useSortedCourseApps(courseId);

  const {
    isLoading: isLoadingUserPermissions,
    isAuthzEnabled,
    canManagePagesAndResources,
  } = useCourseUserPermissions(courseId, getPagesAndResourcesPermissions(courseId));

  // FB-TODO(pages-and-resources): resolve a Learning course route role instead of LEARNING_BASE_URL
  const learningCourseURL = `${getAuthoringConfig().LEARNING_BASE_URL}/course/${courseId}`;
  const redirectUrl = `/course/${courseId}/pages-and-resources`;

  // We want the Xpert learning assistant and unit summaries to appear in the "Content Permissions" section instead,
  // so we split them out of the regular pages list into contentPermissionsPages.
  // courseApps is the array reference held by the React Query cache, so it must not be mutated here
  // (e.g. via splice/sort) or StrictMode's double-render will silently drop entries from the UI.
  const separateAppIds = ['xpert_unit_summary', 'learning_assistant'];
  const contentPermissionsPages = courseApps.filter(app => separateAppIds.includes(app.id));
  const regularPages = courseApps.filter(app => !separateAppIds.includes(app.id));

  if (courseAppsStatus === 'pending' || isLoadingUserPermissions) {
    // eslint-disable-next-line react/jsx-no-useless-fragment
    return <></>;
  }

  // Granular read access is guarded by the router; retain the legacy backend denial here.
  if (!isAuthzEnabled && courseAppsError?.response?.status === 403) {
    return <PermissionDeniedAlert />;
  }

  // When authz is disabled every authenticated user has full edit access.
  const isEditable = !isAuthzEnabled || !!canManagePagesAndResources;
  // FB-TODO(pages-and-resources): config key pluginSlots is dropped: remove this read
  const hasAdditionalCoursePlugin = getConfig()?.pluginSlots?.additional_course_plugin != null;

  return (
    <PagesAndResourcesProvider courseId={courseId} isEditable={isEditable}>
      <Helmet>
        <title>{getPageHeadTitle(courseDetails?.name || '', intl.formatMessage(messages.heading))}</title>
      </Helmet>
      <main className="container container-mw-md px-3">
        <div className="d-flex justify-content-between my-4 my-md-5 align-items-center">
          <h3 className="m-0">{intl.formatMessage(messages.heading)}</h3>
          <Hyperlink
            destination={learningCourseURL}
            target="_blank"
            rel="noopener noreferrer"
            showLaunchIcon={false}
          >
            <Button variant="outline-primary" className="p-2">{intl.formatMessage(messages.viewLiveButton)}</Button>
          </Hyperlink>
        </div>
        <Routes>
          <Route element={isEditable ? <Outlet /> : <Navigate to={redirectUrl} replace />}>
            <Route
              path="discussion/configure/:appId"
              element={
                <PageWrap>
                  <DiscussionsSettings />
                </PageWrap>
              }
            />
            <Route
              path="discussion"
              element={
                <PageWrap>
                  <DiscussionsSettings />
                </PageWrap>
              }
            />
            <Route
              path="discussion/settings"
              element={
                <PageWrap>
                  <DiscussionsSettings />
                </PageWrap>
              }
            />
            <Route
              path=":appId/settings"
              element={
                <PageWrap>
                  <SettingsComponent url={redirectUrl} />
                </PageWrap>
              }
            />
          </Route>
        </Routes>

        <PageGrid
          pages={regularPages}
          pluginSlotComponent={<AdditionalCoursePluginSlot />}
          courseId={courseId}
        />
        {(contentPermissionsPages.length > 0 || hasAdditionalCoursePlugin)
          && (
            <>
              <div className="d-flex justify-content-between my-4 my-md-5 align-items-center">
                <h3 className="m-0">{intl.formatMessage(messages.contentPermissions)}</h3>
              </div>
              <PageGrid
                pages={contentPermissionsPages}
                pluginSlotComponent={<AdditionalCourseContentPluginSlot />}
              />
            </>
          )}
      </main>
    </PagesAndResourcesProvider>
  );
};

export default PagesAndResources;
