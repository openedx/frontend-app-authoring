import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Helmet } from 'react-helmet';
import { FormattedMessage, getSiteConfig, useIntl } from '@openedx/frontend-base';
import {
  Alert,
  ActionRow,
  Button,
  Card,
  Container,
  Hyperlink,
  Icon,
  Stack,
  Tab,
  Tabs,
} from '@openedx/paragon';
import {
  Cached,
  CheckCircle,
  Launch,
  Loop,
} from '@openedx/paragon/icons';

import sumBy from 'lodash/sumBy';
import { useHref, useSearchParams } from 'react-router-dom';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import { getAuthoringPath } from '@src/paths';
import { useCourseUserPermissions, useLibraryViewPermissions } from '@src/authz/hooks';
import { getLibraryUpdatesPermissions } from '@src/authz/permissionHelpers';
import { useStudioHome } from '@src/studio-home/hooks';
import NewsstandIcon from '@src/generic/NewsstandIcon';
import SubHeader from '@src/generic/sub-header/SubHeader';
import Loading from '@src/generic/Loading';
import PermissionDeniedAlert from '@src/generic/PermissionDeniedAlert';
import messages from './messages';
import { useEntityLinksSummaryByDownstreamContext } from './data/apiHooks';
import type { PublishableEntityLinkSummary } from './data/api';
import ReviewTabContent from './ReviewTabContent';
import { OutOfSyncAlert } from './OutOfSyncAlert';
import LegacyLibContentBlockAlert from './LegacyLibContentBlockAlert';

interface LibraryCardProps {
  linkSummary: PublishableEntityLinkSummary;
  canViewLibrary: boolean;
}

export enum CourseLibraryTabs {
  all = 'all',
  review = 'review',
}

const LibraryCard = ({ linkSummary, canViewLibrary }: LibraryCardProps) => {
  // The library's page opens in a new tab through a plain anchor, so its href needs the router's basename.
  const libraryHref = useHref(getAuthoringPath(`/library/${linkSummary.upstreamContextKey}`));

  return (
    <Card className="my-3 border-light-500 border shadow-none">
      <Card.Header
        title={
          <Stack direction="horizontal" gap={2}>
            <Icon src={NewsstandIcon} />
            {linkSummary.upstreamContextTitle}
          </Stack>
        }
        actions={canViewLibrary && (
          <ActionRow>
            <Button
              destination={libraryHref}
              target="_blank"
              className="border border-light-300"
              variant="tertiary"
              as={Hyperlink}
              size="sm"
              showLaunchIcon={false}
              iconAfter={Launch}
            >
              View Library
            </Button>
          </ActionRow>
        )}
        size="sm"
      />
      <Card.Section>
        <Stack
          direction="horizontal"
          gap={4}
          className="x-small"
        >
          <span>
            <FormattedMessage
              {...messages.totalComponentLabel}
              values={{ totalComponents: linkSummary.totalCount }}
            />
          </span>
          {linkSummary.readyToSyncCount > 0 && (
            <Stack direction="horizontal" gap={1}>
              <Icon src={Loop} size="xs" />
              <span>
                <FormattedMessage
                  {...messages.outOfSyncCountLabel}
                  values={{ outOfSyncCount: linkSummary.readyToSyncCount }}
                />
              </span>
            </Stack>
          )}
        </Stack>
      </Card.Section>
    </Card>
  );
};

export const CourseLibraries = () => {
  const intl = useIntl();
  const { courseId, courseDetails } = useCourseAuthoringContext();
  const [searchParams] = useSearchParams();
  const [tabKey, setTabKey] = useState<CourseLibraryTabs>(
    () => searchParams.get('tab') as CourseLibraryTabs,
  );
  const [showReviewAlert, setShowReviewAlert] = useState(false);
  const { data: libraries, isLoading } = useEntityLinksSummaryByDownstreamContext(courseId);
  const outOfSyncCount = useMemo(() => sumBy(libraries, (lib) => lib.readyToSyncCount), [libraries]);
  const libraryKeys = useMemo(() => (libraries || []).map((lib) => lib.upstreamContextKey), [libraries]);
  const { data: libraryViewPermissions } = useLibraryViewPermissions(libraryKeys);
  const {
    isLoadingPage: isLoadingStudioHome,
    isFailedLoadingPage: isFailedLoadingStudioHome,
    librariesV2Enabled,
  } = useStudioHome();

  const {
    isLoading: isLoadingUserPermissions,
    canViewLibraryUpdates,
    canManageLibraryUpdates,
  } = useCourseUserPermissions(courseId, getLibraryUpdatesPermissions(courseId));

  const onAlertReview = () => {
    setTabKey(CourseLibraryTabs.review);
  };

  const tabChange = useCallback((selectedTab: CourseLibraryTabs) => {
    setTabKey(selectedTab);
  }, []);

  useEffect(() => {
    setTabKey((prev) => {
      if (outOfSyncCount > 0) {
        return CourseLibraryTabs.review;
      }
      if (prev) {
        return prev;
      }
      /* istanbul ignore next */
      return CourseLibraryTabs.all;
    });
  }, [outOfSyncCount]);

  const renderLibrariesTabContent = useCallback(() => {
    if (isLoading) {
      return <Loading />;
    }
    if (libraries?.length === 0) {
      return (
        <small>
          <FormattedMessage {...messages.homeTabDescriptionEmpty} />
        </small>
      );
    }
    return (
      <>
        <small>
          <FormattedMessage {...messages.homeTabDescription} />
        </small>
        {libraries?.map((library) => (
          <LibraryCard
            linkSummary={library}
            key={library.upstreamContextKey}
            canViewLibrary={!!libraryViewPermissions?.[library.upstreamContextKey]}
          />
        ))}
      </>
    );
  }, [libraries, isLoading, libraryViewPermissions]);

  const renderReviewTabContent = useCallback(() => {
    if (isLoading) {
      return <Loading />;
    }
    if (tabKey !== CourseLibraryTabs.review) {
      return null;
    }
    if (!outOfSyncCount) {
      return (
        <Stack direction="horizontal" gap={2}>
          <Icon src={CheckCircle} size="xs" />
          <small>
            <FormattedMessage {...messages.reviewTabDescriptionEmpty} />
          </small>
        </Stack>
      );
    }
    return <ReviewTabContent courseId={courseId} readOnly={!canManageLibraryUpdates} />;
  }, [canManageLibraryUpdates, outOfSyncCount, isLoading, tabKey]);

  if (isLoadingUserPermissions) {
    return (
      <main>
        <Loading />
      </main>
    );
  }

  if (!canViewLibraryUpdates) {
    return (
      <main>
        <PermissionDeniedAlert />
      </main>
    );
  }

  if (!isLoadingStudioHome && (!librariesV2Enabled || isFailedLoadingStudioHome)) {
    return (
      <main>
        <Alert variant="danger">
          <FormattedMessage {...messages.librariesV2DisabledError} />
        </Alert>
      </main>
    );
  }

  return (
    <>
      <Helmet>
        <title>
          {intl.formatMessage(messages.pageTitle, {
            headingTitle: intl.formatMessage(messages.headingTitle),
            courseName: courseDetails?.name ?? '',
            siteName: getSiteConfig().siteName,
          })}
        </title>
      </Helmet>
      <Container as="main" size="xl" className="px-4 pt-4 mt-3">
        <OutOfSyncAlert
          courseId={courseId}
          onReview={onAlertReview}
          showAlert={showReviewAlert && tabKey === CourseLibraryTabs.all}
          setShowAlert={setShowReviewAlert}
        />
        <SubHeader
          title={<FormattedMessage {...messages.headingTitle} />}
          subtitle={intl.formatMessage(messages.headingSubtitle)}
          headerActions={(canManageLibraryUpdates && !showReviewAlert && outOfSyncCount > 0 &&
              tabKey === CourseLibraryTabs.all) ?
            (
              <Button
                variant="primary"
                onClick={onAlertReview}
                iconBefore={Cached}
              >
                <FormattedMessage {...messages.reviewUpdatesBtn} />
              </Button>
            ) :
            null}
          hideBorder
        />
        <section className="mb-4">
          <Tabs
            id="course-library-tabs"
            activeKey={tabKey}
            onSelect={tabChange}
          >
            <Tab
              eventKey={CourseLibraryTabs.all}
              title={intl.formatMessage(messages.homeTabTitle)}
              className="px-2 mt-3"
            >
              {renderLibrariesTabContent()}
            </Tab>
            <Tab
              eventKey={CourseLibraryTabs.review}
              title={
                <Stack direction="horizontal" gap={1}>
                  <Icon src={Loop} />
                  <FormattedMessage {...messages.reviewTabTitle} />
                </Stack>
              }
              notification={outOfSyncCount}
              className="px-2 mt-3"
            >
              <LegacyLibContentBlockAlert courseId={courseId} />
              {renderReviewTabContent()}
            </Tab>
          </Tabs>
        </section>
      </Container>
    </>
  );
};
