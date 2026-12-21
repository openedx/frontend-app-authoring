import PropTypes from 'prop-types';
import { useIntl, getSiteConfig } from '@openedx/frontend-base';
import {
  Button,
  Container,
  Row,
  Col,
} from '@openedx/paragon';
import { useLocation, useNavigate } from 'react-router-dom';
import messages from './messages';
import { isLibraryV1Key } from '../../../generic/key-utils';
import { getAuthoringPath } from '@src/paths';
import { navigateTo } from '../../hooks';
import { useBlockAncestors } from '../../data/apiHooks';

/**
 * An error page that displays a generic message for unexpected errors.  Also contains a "Try
 * Again" button to refresh the page.
 *
 * The way back is the block's unit page, or the course outline while the unit is not known. Both are pages of this
 * app. A v1 library's page belongs to legacy Studio, so going back to one is a full page load.
 */
const ErrorPage = ({
  message,
  learningContextId,
}) => {
  const intl = useIntl();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { data: ancestors } = useBlockAncestors();
  const outlineType = isLibraryV1Key(learningContextId) ? 'library' : 'course';
  const unitPath = ancestors
    ? getAuthoringPath(`/course/${learningContextId}/container/${ancestors.ancestors[0].id}`)
    : null;

  const returnToUnit = () => {
    if (pathname === unitPath || pathname.startsWith(`${unitPath}/`)) {
      // The editor is open over that unit page, so going back to it reloads the page.
      global.location.reload();
    } else {
      navigate(unitPath);
    }
  };

  const returnToOutline = () => {
    if (outlineType === 'library') {
      navigateTo(`${getSiteConfig().cmsBaseUrl}/library/${learningContextId}`);
    } else {
      navigate(getAuthoringPath(`/course/${learningContextId}`));
    }
  };

  return (
    <Container fluid className="py-5 justify-content-center align-items-start text-center">
      <Row>
        <Col>
          <p className="text-muted">
            {intl.formatMessage(messages.unexpectedError)}
          </p>
          {message && (
            <div role="alert" className="my-4">
              <p>{message}</p>
            </div>
          )}
          <Row className="justify-content-center">
            {learningContextId && (unitPath && outlineType !== 'library' ?
              (
                <Button className="mr-2" variant="outline-primary" onClick={returnToUnit}>
                  {intl.formatMessage(messages.returnToUnitPageLabel)}
                </Button>
              ) :
              (
                <Button className="mr-2" variant="outline-primary" onClick={returnToOutline}>
                  {intl.formatMessage(messages.returnToOutlineLabel, { outlineType })}
                </Button>
              ))}
            <Button className="ml-2" onClick={() => global.location.reload()}>
              {intl.formatMessage(messages.unexpectedErrorButtonLabel)}
            </Button>
          </Row>
        </Col>
      </Row>
    </Container>
  );
};

ErrorPage.propTypes = {
  message: PropTypes.string,
  learningContextId: PropTypes.string.isRequired,
};

ErrorPage.defaultProps = {
  message: null,
};

export default ErrorPage;
