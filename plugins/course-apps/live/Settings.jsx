// oxlint-disable unicorn/no-thenable
import React, { useState } from 'react';
import { camelCase } from 'lodash';
import { useIntl } from '@edx/frontend-platform/i18n';
import PropTypes from 'prop-types';
import * as Yup from 'yup';
import SelectableBox from 'CourseAuthoring/editors/sharedComponents/SelectableBox';
import AppSettingsModal from 'CourseAuthoring/pages-and-resources/app-settings-modal/AppSettingsModal';
import { useCourseAuthoringContext } from 'CourseAuthoring/CourseAuthoringContext';

import { deNormalizeSettings, normalizeSettings } from './data/api';
import { useLiveConfiguration, useLiveProviders, useSaveLiveConfiguration } from './data/apiHooks';
import { iconsSrc, bbbPlanTypes } from './constants';
import messages from './messages';
import ZoomSettings from './ZoomSettings';
import BBBSettings from './BBBSettings';

const LiveSettings = ({
  onClose,
}) => {
  const intl = useIntl();
  const { courseId } = useCourseAuthoringContext();
  const providersQuery = useLiveProviders(courseId);
  const configurationQuery = useLiveConfiguration(courseId);
  const saveMutation = useSaveLiveConfiguration(courseId);

  // The provider picked in the form. Until the user picks one, it is the provider configured for
  // the course.
  const [pickedAppId, setPickedAppId] = useState(null);
  // When the user switches provider, the values entered so far are kept here (per provider), so
  // they come back if the user switches back before saving.
  const [draft, setDraft] = useState(null);

  const availableProviders = providersQuery.data?.apps.map((provider) => provider.id) ?? [];
  const selectedAppId = pickedAppId ?? providersQuery.data?.activeAppId ?? null;
  const savedSettings = configurationQuery.data;
  const enabled = draft ? draft.enabled : savedSettings?.enabled;
  const piiSharingAllowed = draft ? draft.piiSharingAllowed : savedSettings?.piiSharingAllowed;
  const appConfig = draft?.appConfigs[selectedAppId] ?? (
    savedSettings?.appConfig.id === selectedAppId ? savedSettings.appConfig : undefined
  );
  const app = providersQuery.data?.apps.find((provider) => provider.id === selectedAppId);

  const liveConfiguration = {
    enabled: enabled || false,
    consumerKey: appConfig?.consumerKey || '',
    consumerSecret: appConfig?.consumerSecret || '',
    launchUrl: appConfig?.launchUrl || '',
    launchEmail: appConfig?.launchEmail || '',
    provider: selectedAppId || 'zoom',
    piiSharingEnable: piiSharingAllowed || false,
    piiSharingUsername: app?.piiSharing?.username || false,
    piiSharingEmail: app?.piiSharing?.email || false,
    tierType: appConfig?.tierType || '',
  };

  const validationSchema = {
    enabled: Yup.boolean(),
    consumerKey: Yup.string().when(['provider', 'tierType'], {
      is: (provider, tier) =>
        provider === 'zoom' || (provider === 'big_blue_button' && tier === bbbPlanTypes.commercial),
      then: Yup.string().required(intl.formatMessage(messages.consumerKeyRequired)),
    }),
    consumerSecret: Yup.string().when(['provider', 'tierType'], {
      is: (provider, tier) =>
        provider === 'zoom' || (provider === 'big_blue_button' && tier === bbbPlanTypes.commercial),
      then: Yup.string().notRequired(intl.formatMessage(messages.consumerSecretRequired)),
    }),
    launchUrl: Yup.string().when(['provider', 'tierType'], {
      is: (provider, tier) =>
        provider === 'zoom' || (provider === 'big_blue_button' && tier === bbbPlanTypes.commercial),
      then: Yup.string().required(intl.formatMessage(messages.launchUrlRequired)),
    }),
    launchEmail: Yup.string(),
  };

  const handleProviderChange = (providerId, setFieldValue, values) => {
    // Round-trip the values through the API format, so the draft looks like saved settings.
    const { appConfig: draftAppConfig, ...draftSettings } = normalizeSettings(deNormalizeSettings(values));
    setDraft((prev) => ({
      ...draftSettings,
      appConfigs: { ...prev?.appConfigs, [draftAppConfig.id]: draftAppConfig },
    }));
    setPickedAppId(providerId);
    setFieldValue('provider', providerId);
  };

  const handleSettingsSave = async (values) => {
    try {
      await saveMutation.mutateAsync(values);
      return true;
    } catch {
      return false;
    }
  };

  return (
    <AppSettingsModal
      appId="live"
      title={intl.formatMessage(messages.heading)}
      enableAppHelp={intl.formatMessage(messages.enableLiveHelp)}
      enableAppLabel={intl.formatMessage(messages.enableLiveLabel)}
      learnMoreText={intl.formatMessage(messages.enableLiveLink)}
      onClose={onClose}
      initialValues={liveConfiguration}
      validationSchema={validationSchema}
      onSettingsSave={handleSettingsSave}
      isLoading={providersQuery.isPending || configurationQuery.isPending}
      isError={providersQuery.isError || configurationQuery.isError}
      configureBeforeEnable
      enableReinitialize
    >
      {({ values, setFieldValue }) => (
        <>
          <h4 className="my-3">{intl.formatMessage(messages.selectProvider)}</h4>
          <SelectableBox.Set
            type="checkbox"
            value={values.provider}
            onChange={(event) => handleProviderChange(event.target.value, setFieldValue, values)}
            name="provider"
            columns={3}
            className="mb-3"
          >
            {availableProviders.map((provider) => (
              <SelectableBox value={provider} type="checkbox" key={provider}>
                <div className="d-flex flex-column align-items-center">
                  {/* The provider name is shown right below, so the logo is decorative (empty alt). */}
                  <img src={iconsSrc[`${camelCase(provider)}`]} alt="" height={24} />
                  <span>{intl.formatMessage(messages[`appName-${camelCase(provider)}`])}</span>
                </div>
              </SelectableBox>
            ))}
          </SelectableBox.Set>
          {values.provider === 'zoom' ?
            <ZoomSettings values={values} />
            : (
              <BBBSettings
                values={values}
                setFieldValue={setFieldValue}
              />
            )}
        </>
      )}
    </AppSettingsModal>
  );
};

LiveSettings.propTypes = {
  onClose: PropTypes.func.isRequired,
};

export default LiveSettings;
