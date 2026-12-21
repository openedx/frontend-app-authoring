import React from 'react';
import { FormattedMessage } from '@openedx/frontend-base';
import { Alert } from '@openedx/paragon';

const PermissionDeniedAlert = () => (
  <Alert variant="danger" data-testid="permissionDeniedAlert">
    <FormattedMessage
      id="authoring.alert.error.permission"
      defaultMessage="You are not authorized to view this page. If you feel you should have access, please reach out to your course team admin to be given access."
    />
  </Alert>
);

export default PermissionDeniedAlert;
