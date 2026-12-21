import React from 'react';
import { FormattedMessage, useIntl } from '@openedx/frontend-base';
import { Alert } from '@openedx/paragon';
import { getAuthoringConfig } from '@src/config';

import messages from '@src/messages';

const SaveFormConnectionErrorAlert = () => {
  const intl = useIntl();
  return (
    <Alert variant="danger" data-testid="connectionErrorAlert">
      <FormattedMessage
        id="authoring.alert.save.error.connection"
        defaultMessage="We encountered a technical error when applying changes. This might be a temporary issue, so please try again in a few minutes. If the problem persists, please go to the {supportLink} for help."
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

export default SaveFormConnectionErrorAlert;
