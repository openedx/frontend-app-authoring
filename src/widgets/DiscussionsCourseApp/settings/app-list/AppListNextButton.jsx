import React, { useCallback } from 'react';
import { useIntl } from '@openedx/frontend-base';
import { Button } from '@openedx/paragon';

import { useDiscussionsContext } from '../DiscussionsProvider';

import messages from './messages';

const AppListNextButton = () => {
  const intl = useIntl();
  const { configureApp, selectedAppId } = useDiscussionsContext();

  const handleStartConfig = useCallback(() => {
    configureApp(selectedAppId);
  }, [configureApp, selectedAppId]);

  return (
    <Button
      variant="primary"
      onClick={handleStartConfig}
    >
      {intl.formatMessage(messages.nextButton)}
    </Button>
  );
};

export default AppListNextButton;
