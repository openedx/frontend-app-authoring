import type { ReactElement, ReactNode } from 'react';
import { Helmet } from 'react-helmet';
import {
  Container,
  Icon,
  Layout,
  Row,
} from '@openedx/paragon';
import { Error } from '@openedx/paragon/icons';
import { useIntl } from '@openedx/frontend-base';

import Loading from '@src/generic/Loading';
import AlertMessage from '@src/generic/alert-message';
import InternetConnectionAlert from '@src/generic/internet-connection-alert';
import SubHeader from '@src/generic/sub-header/SubHeader';
import HomeSidebar from './home-sidebar';
import VerifyEmailLayout from './verify-email-layout';
import messages from './messages';
import type { useStudioHome } from './hooks';

interface Props {
  /** The page's heading. */
  title: string;
  /** The page's document title. */
  documentTitle: string;
  /** The buttons and links beside the heading. Shown once the Studio Home data is in and the user is active. */
  headerActions: ReactElement[];
  /** What `useStudioHome()` returned to the page. */
  studioHome: ReturnType<typeof useStudioHome>;
  /** The page's own content, beside the help sidebar. Shown once the Studio Home data is in and the user is active. */
  children: ReactNode;
}

/**
 * What the Courses and Libraries pages share: the document title, the sub-header block with the page's heading and
 * actions, the loading, failed and "verify your email" states, the help sidebar, and the connection alert.
 */
const StudioHomeLayout = ({
  title,
  documentTitle,
  headerActions,
  studioHome,
  children,
}: Props) => {
  const intl = useIntl();
  const {
    isLoadingPage,
    isFailedLoadingPage,
    studioHomeData,
    anyQueryIsFailed,
    anyQueryIsPending,
  } = studioHome;
  const { userIsActive } = studioHomeData;

  const getMainBody = () => {
    if (isFailedLoadingPage) {
      return (
        <AlertMessage
          variant="danger"
          description={
            <Row className="m-0 align-items-center">
              <Icon src={Error} className="text-danger-500 mr-1" />
              <span>{intl.formatMessage(messages.homePageLoadFailedMessage)}</span>
            </Row>
          }
        />
      );
    }
    if (!userIsActive) {
      return <VerifyEmailLayout />;
    }
    return (
      <Layout
        lg={[{ span: 9 }, { span: 3 }]}
        md={[{ span: 9 }, { span: 3 }]}
        sm={[{ span: 9 }, { span: 3 }]}
        xs={[{ span: 9 }, { span: 3 }]}
        xl={[{ span: 9 }, { span: 3 }]}
      >
        <Layout.Element>
          <section>
            {children}
          </section>
        </Layout.Element>
        <Layout.Element>
          <HomeSidebar />
        </Layout.Element>
      </Layout>
    );
  };

  return (
    <>
      <Helmet>
        <title>{documentTitle}</title>
      </Helmet>
      <main>
        {isLoadingPage ?
          <Loading /> :
          (
            <Container size="xl" className="p-4 mt-3">
              <section className="mb-4">
                <article className="studio-home-sub-header">
                  <section>
                    <SubHeader
                      title={title}
                      headerActions={!isFailedLoadingPage && userIsActive ? headerActions : []}
                    />
                  </section>
                </article>
                {getMainBody()}
              </section>
            </Container>
          )}
      </main>
      {!isLoadingPage && (
        <div className="alert-toast">
          <InternetConnectionAlert
            isFailed={anyQueryIsFailed}
            isQueryPending={anyQueryIsPending}
          />
        </div>
      )}
    </>
  );
};

export default StudioHomeLayout;
