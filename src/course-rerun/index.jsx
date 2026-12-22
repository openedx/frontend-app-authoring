import React from 'react';
import { Helmet } from 'react-helmet';
import { getSiteConfig } from '@openedx/frontend-base';
import {
  Container,
  Layout,
  Stack,
  ActionRow,
  Button,
} from '@openedx/paragon';

import { useNavigate, useParams } from 'react-router-dom';

import Loading from '@src/generic/Loading';
import InternetConnectionAlert from '@src/generic/internet-connection-alert';
import CourseRerunForm from './course-rerun-form';
import CourseRerunSideBar from './course-rerun-sidebar';
import messages from './messages';
import { getAuthoringPath } from '@src/paths';
import { useCourseRerun } from './hooks';

const CourseRerun = () => {
  const { courseId } = useParams();
  const navigate = useNavigate();
  const {
    intl,
    displayName,
    isLoadingOrganizations,
    isSaving,
    isSavingFailed,
    initialFormValues,
    originalCourseData,
  } = useCourseRerun(courseId);

  if (isLoadingOrganizations) {
    return (
      <main>
        <Loading />
      </main>
    );
  }

  const handleRerunCourseCancel = () => {
    navigate(getAuthoringPath('/home'));
  };

  return (
    <>
      <Helmet>
        <title>
          {intl.formatMessage(messages.pageTitle, {
            // The course ID stands in for its name until the course's data is in.
            courseName: displayName || courseId,
            siteName: getSiteConfig().siteName,
          })}
        </title>
      </Helmet>
      <Container as="main" size="xl" className="small p-4 mt-3">
        <section className="mb-4">
          <article>
            <section>
              <header className="d-flex">
                <Stack>
                  <h2>
                    {intl.formatMessage(messages.rerunTitle)} {displayName}
                  </h2>
                  <span className="large">{originalCourseData}</span>
                </Stack>
                <ActionRow className="ml-auto">
                  <Button variant="outline-primary" size="sm" onClick={handleRerunCourseCancel}>
                    {intl.formatMessage(messages.cancelButton)}
                  </Button>
                </ActionRow>
              </header>
              <hr />
            </section>
          </article>
          <Layout
            lg={[{ span: 9 }, { span: 3 }]}
            md={[{ span: 9 }, { span: 3 }]}
            sm={[{ span: 9 }, { span: 3 }]}
            xs={[{ span: 9 }, { span: 3 }]}
            xl={[{ span: 9 }, { span: 3 }]}
          >
            <Layout.Element>
              <CourseRerunForm
                initialFormValues={initialFormValues}
                onClickCancel={handleRerunCourseCancel}
              />
            </Layout.Element>
            <Layout.Element>
              <CourseRerunSideBar />
            </Layout.Element>
          </Layout>
        </section>
      </Container>
      <div className="alert-toast">
        <InternetConnectionAlert
          isFailed={isSavingFailed}
          isQueryPending={isSaving}
        />
      </div>
    </>
  );
};

export default CourseRerun;
