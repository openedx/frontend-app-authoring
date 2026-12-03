import React, {
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import PropTypes from 'prop-types';

import { useNavigate } from 'react-router-dom';

import { useIntl } from '@edx/frontend-platform/i18n';
import {
  ActionRow,
  Container,
  ModalDialog,
} from '@openedx/paragon';

import Loading from '@src/generic/Loading';
import SaveFormConnectionErrorAlert from '@src/generic/SaveFormConnectionErrorAlert';
import { PagesAndResourcesContext } from '@src/pages-and-resources/PagesAndResourcesProvider';
import { useDiscussionsContext } from '../DiscussionsProvider';
import { useDiscussionsProviders, useDiscussionsSettings } from '../data/apiHooks';
import OpenedXConfigForm from './apps/openedx';
import LtiConfigForm from './apps/lti';
import AppConfigFormProvider, { AppConfigFormContext } from './AppConfigFormProvider';
import AppConfigFormSaveButton from './AppConfigFormSaveButton';
import messages from './messages';

const AppConfigForm = ({
  courseId,
}) => {
  const intl = useIntl();
  const navigate = useNavigate();

  const { formRef } = useContext(AppConfigFormContext);
  const { path: pagesAndResourcesPath } = useContext(PagesAndResourcesContext);
  const { selectedAppId, saveSettings } = useDiscussionsContext();
  const { data: providers, isPending: isPendingProviders } = useDiscussionsProviders(courseId);
  const { isPending: isPendingSettings } = useDiscussionsSettings(courseId, selectedAppId);
  const activeAppId = providers?.activeAppId;

  const [confirmationDialogVisible, setConfirmationDialogVisible] = useState(false);

  // Don't show the error of a save that was made before this form was opened.
  const { reset: resetSave } = saveSettings;
  useEffect(() => {
    resetSave();
  }, [resetSave]);

  // This is a callback that gets called after the form has been submitted successfully.
  const handleSubmit = useCallback((values) => {
    const needsConfirmation = activeAppId !== selectedAppId;
    if (needsConfirmation && !confirmationDialogVisible) {
      setConfirmationDialogVisible(true);
    } else {
      setConfirmationDialogVisible(false);
      saveSettings.mutate(
        { appId: selectedAppId, values },
        { onSuccess: () => navigate(pagesAndResourcesPath) },
      );
    }
  }, [activeAppId, confirmationDialogVisible, selectedAppId, saveSettings.mutate, pagesAndResourcesPath]);

  if (!selectedAppId || isPendingProviders || isPendingSettings) {
    return <Loading />;
  }

  // A permission error is handled by DiscussionsSettings, which hides the whole form.
  const alert = saveSettings.isError ? <SaveFormConnectionErrorAlert /> : null;

  let form;
  if (selectedAppId === 'legacy') {
    form = (
      <OpenedXConfigForm
        formRef={formRef}
        onSubmit={handleSubmit}
        legacy
      />
    );
  } else if (selectedAppId === 'openedx') {
    form = (
      <OpenedXConfigForm
        formRef={formRef}
        onSubmit={handleSubmit}
        legacy={false}
      />
    );
  } else {
    form = (
      <LtiConfigForm
        formRef={formRef}
        onSubmit={handleSubmit}
      />
    );
  }

  return (
    <Container size="sm" className="px-sm-0 py-sm-5 p-0" data-testid="appConfigForm">
      {alert}
      {form}
      <ModalDialog
        hasCloseButton={false}
        isOpen={confirmationDialogVisible}
        onClose={() => setConfirmationDialogVisible(false)}
        title={intl.formatMessage(messages.ok)}
      >
        <ModalDialog.Header className="pt-4">
          <ModalDialog.Title className="h4 m-0" style={{ fontSize: '1.125rem' }}>
            {intl.formatMessage(messages.confirmConfigurationChange)}
          </ModalDialog.Title>
        </ModalDialog.Header>
        <ModalDialog.Body className="overflow-hidden text-primary-700">
          {intl.formatMessage(messages.configurationChangeConsequence)}
        </ModalDialog.Body>
        <ModalDialog.Footer>
          <ActionRow>
            <ModalDialog.CloseButton variant="tertiary">
              {intl.formatMessage(messages.cancel)}
            </ModalDialog.CloseButton>
            <AppConfigFormSaveButton labelText={intl.formatMessage(messages.ok)} />
          </ActionRow>
        </ModalDialog.Footer>
      </ModalDialog>
    </Container>
  );
};

AppConfigForm.propTypes = {
  courseId: PropTypes.string.isRequired,
};

const IntlAppConfigForm = AppConfigForm;

IntlAppConfigForm.Provider = AppConfigFormProvider;
IntlAppConfigForm.SaveButton = AppConfigFormSaveButton;

export default IntlAppConfigForm;
