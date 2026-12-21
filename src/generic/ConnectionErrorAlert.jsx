import React from 'react';
import { useIntl, FormattedMessage } from '@openedx/frontend-base';
import { Alert } from '@openedx/paragon';
import { getAuthoringConfig } from '@src/config';

import messages from '@src/messages';

const ConnectionErrorAlert = () => {
  const intl = useIntl();
  return (
    <Alert variant="danger" data-testid="connectionErrorAlert">
      <FormattedMessage
        {...messages.connectionError}
        values={{
          supportLink: (
            <Alert.Link href={getAuthoringConfig().SUPPORT_URL}>
              {intl.formatMessage(messages.supportText)}
            </Alert.Link>
          ),
        }}
      />
    </Alert>
  );
};

export default ConnectionErrorAlert;
