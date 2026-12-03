import React, { useCallback, useContext } from 'react';
import PropTypes from 'prop-types';
import { useIntl } from '@edx/frontend-platform/i18n';
import { getAuthenticatedUser } from '@edx/frontend-platform/auth';
import { StatefulButton } from '@openedx/paragon';

import messages from './messages';
import { AppConfigFormContext } from './AppConfigFormProvider';
import { useDiscussionsContext } from '../DiscussionsProvider';
import { useDiscussionsProviders } from '../data/apiHooks';

const AppConfigFormSaveButton = ({ labelText }) => {
  const intl = useIntl();
  const { courseId, selectedAppId, saveSettings } = useDiscussionsContext();
  const { data: providers } = useDiscussionsProviders(courseId);

  const app = providers?.apps.find(({ id }) => id === selectedAppId);
  const canSubmit = getAuthenticatedUser().administrator || !app?.adminOnlyConfig;

  const { formRef } = useContext(AppConfigFormContext);

  const submitButtonState = saveSettings.isPending ? 'pending' : 'default';

  // This causes the form to be submitted from a button outside the form.
  const handleSave = useCallback(() => {
    // https://developer.mozilla.org/en-US/docs/Web/API/Event/Event
    // cancelable: (optional) a Boolean indicating whether the event can be canceled. The default is false.
    // cancelable: true cancels the untrusted event and safari, chrome cancel the untrusted event by default
    formRef.current.dispatchEvent(
      new Event('submit', {
        cancelable: true,
        bubbles: true,
      }),
    );
  }, [formRef]);

  return (
    canSubmit && (
      <StatefulButton
        labels={{
          default: labelText || intl.formatMessage(messages.saveButton),
          pending: intl.formatMessage(messages.savingButton),
          complete: intl.formatMessage(messages.savedButton),
        }}
        state={submitButtonState}
        onClick={handleSave}
        style={{ minWidth: '88px' }}
      />
    )
  );
};

AppConfigFormSaveButton.propTypes = {
  labelText: PropTypes.string,
};

AppConfigFormSaveButton.defaultProps = {
  labelText: '',
};

export default AppConfigFormSaveButton;
