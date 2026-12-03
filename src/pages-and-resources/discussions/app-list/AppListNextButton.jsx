import React, { useCallback, useContext } from 'react';
import { useIntl } from '@edx/frontend-platform/i18n';
import { Button } from '@openedx/paragon';
import { useNavigate } from 'react-router-dom';

import { PagesAndResourcesContext } from '@src/pages-and-resources/PagesAndResourcesProvider';
import { useDiscussionsContext } from '../DiscussionsProvider';

import messages from './messages';

const AppListNextButton = () => {
  const intl = useIntl();
  const { path: discussionsPath, selectedAppId } = useDiscussionsContext();
  const { isEditable } = useContext(PagesAndResourcesContext);
  const navigate = useNavigate();

  const handleStartConfig = useCallback(() => {
    navigate(`${discussionsPath}/configure/${selectedAppId}`);
  }, [discussionsPath, selectedAppId]);

  return (
    <Button
      variant="primary"
      onClick={handleStartConfig}
      disabled={!isEditable}
    >
      {intl.formatMessage(messages.nextButton)}
    </Button>
  );
};

export default AppListNextButton;
