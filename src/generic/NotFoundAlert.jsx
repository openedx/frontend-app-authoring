import React from 'react';
import { FormattedMessage } from '@openedx/frontend-base';
import { Alert } from '@openedx/paragon';

const NotFoundAlert = () => (
  <Alert variant="danger" data-testid="notFoundAlert">
    <FormattedMessage
      id="authoring.alert.error.notfound"
      defaultMessage="Not found."
    />
  </Alert>
);

export default NotFoundAlert;
