import React, {
  useCallback,
  useEffect,
  useMemo,
  useState,
  useContext,
} from 'react';
import { useIntl } from '@edx/frontend-platform/i18n';
import {
  CardGrid,
  Container,
  breakpoints,
  Form,
  ActionRow,
  AlertModal,
  Button,
  StatefulButton,
} from '@openedx/paragon';
import Responsive from 'react-responsive';
import { getAuthenticatedUser } from '@edx/frontend-platform/auth';
import Loading from '@src/generic/Loading';
import AppCard from './AppCard';
import messages from './messages';
import FeaturesTable from './FeaturesTable';
import AppListNextButton from './AppListNextButton';
import useIsOnSmallScreen from '../data/hook';
import { useDiscussionsProviders, useDiscussionsSettings } from '../data/apiHooks';
import { useDiscussionsContext } from '../DiscussionsProvider';
import { PagesAndResourcesContext } from '@src/pages-and-resources/PagesAndResourcesProvider';
import { discussionRestriction } from '../data/constants';

const AppList = () => {
  const intl = useIntl();
  const { isEditable } = useContext(PagesAndResourcesContext);
  const {
    courseId,
    selectedAppId,
    selectApp,
    setHasValidationError,
    saveSettings,
  } = useDiscussionsContext();
  const { data: providers, isPending: isPendingProviders } = useDiscussionsProviders(courseId);
  // The settings of the provider in use, which hold whether the discussion tab is shown.
  const { data: settings, isPending: isPendingSettings } = useDiscussionsSettings(courseId);
  const apps = providers?.apps ?? [];
  const features = providers?.features ?? [];
  const activeAppId = providers?.activeAppId;
  const enabled = settings?.enabled;
  const postingRestrictions = settings?.postingRestrictions;
  // Starts out true while the settings load, so the "hide discussion tab" dialog doesn't flash open.
  const [discussionTabToggle, setDiscussionTabToggle] = useState(enabled ?? true);
  const isGlobalStaff = getAuthenticatedUser().administrator;
  const ltiProvider = !['openedx', 'legacy'].includes(activeAppId);
  const isOnSmallScreen = useIsOnSmallScreen();

  const showOneEdxProvider = useMemo(() =>
    apps.filter(app => (
      activeAppId === 'openedx' ? app.id !== 'legacy' : app.id !== 'openedx'
    )), [apps, activeAppId]);

  // Coming back to the list clears the "Incomplete" mark of the settings step.
  useEffect(() => {
    setHasValidationError(false);
  }, [selectedAppId, activeAppId]);

  useEffect(() => {
    setDiscussionTabToggle(enabled);
  }, [enabled]);

  const handleSelectApp = useCallback((appId) => {
    selectApp(appId);
  }, [selectApp]);

  const updateSettings = useCallback((enabledDiscussion) => {
    saveSettings.mutate({
      appId: selectedAppId,
      values: {
        enabled: enabledDiscussion,
        postingRestrictions: enabledDiscussion ? postingRestrictions : discussionRestriction.ENABLED,
      },
    });
  }, [saveSettings.mutate, selectedAppId, postingRestrictions]);

  const handleClose = useCallback(() => {
    setDiscussionTabToggle(enabled);
  }, [enabled]);

  const handleOk = useCallback(() => {
    setDiscussionTabToggle(false);
    updateSettings(false);
  }, [updateSettings]);

  const handleChange = useCallback((e) => {
    const toggleVal = e.target.checked;
    if (!toggleVal) {
      updateSettings(!toggleVal);
    } else {
      setDiscussionTabToggle(!toggleVal);
    }
  }, [updateSettings]);

  if (!selectedAppId || isPendingProviders || isPendingSettings) {
    return <Loading />;
  }

  if (apps.length === 0) {
    return (
      <Container className="mt-5">
        <p>{intl.formatMessage(messages.noApps)}</p>
      </Container>
    );
  }

  const showAppCard = (filteredApps) =>
    filteredApps.map(app => (
      <AppCard
        key={app.id}
        app={app}
        selected={app.id === selectedAppId}
        onClick={handleSelectApp}
        features={features}
      />
    ));

  return (
    <div className="my-sm-4" data-testid="appList">
      <div className={!isOnSmallScreen ? 'd-flex flex-row justify-content-between align-items-center' : 'mb-4'}>
        <h3 className={isOnSmallScreen ? 'mb-3' : 'm-0'}>
          {intl.formatMessage(messages.heading)}
        </h3>
        <Form.Switch
          floatLabelLeft
          className="text-primary-500 align-items-center"
          labelClassName="line-height-24"
          onChange={handleChange}
          checked={!enabled}
          data-testid="hide-discussion"
          disabled={!isEditable}
        >
          {intl.formatMessage(messages.hideDiscussionTab)}
        </Form.Switch>
      </div>
      <CardGrid
        columnSizes={{
          xs: 12,
          sm: 6,
          lg: 4,
          xl: 4,
        }}
        className={!isOnSmallScreen && 'mt-5'}
      >
        {(isGlobalStaff || ltiProvider) ? showAppCard(apps) : showAppCard(showOneEdxProvider)}
      </CardGrid>
      <Responsive minWidth={breakpoints.small.minWidth}>
        <h3 className="my-sm-5 my-4">
          {intl.formatMessage(messages.supportedFeatures)}
        </h3>
        <div className="app-list-data-table">
          <FeaturesTable
            apps={apps}
            features={features}
          />
        </div>
      </Responsive>
      <AlertModal
        title={intl.formatMessage(messages.hideDiscussionTabTitle)}
        isOpen={enabled && !discussionTabToggle}
        onClose={handleClose}
        isBlocking
        className="hide-discussion-modal"
        footerNode={
          <ActionRow>
            <Button variant="link" className="text-decoration-none bg-black" onClick={handleClose}>
              {intl.formatMessage(messages.hideDiscussionCancelButton)}
            </Button>
            <StatefulButton
              labels={{
                default: intl.formatMessage(messages.hideDiscussionOkButton),
              }}
              state={saveSettings.isPending ? 'pending' : 'default'}
              className="ml-2"
              variant="primary"
              onClick={handleOk}
              disabled={!isEditable}
            />
          </ActionRow>
        }
      >
        <p className="bg-black">
          {intl.formatMessage(messages.hideDiscussionTabMessage)}
        </p>
      </AlertModal>
    </div>
  );
};

const IntlAppList = AppList;

IntlAppList.NextButton = AppListNextButton;

export default IntlAppList;
