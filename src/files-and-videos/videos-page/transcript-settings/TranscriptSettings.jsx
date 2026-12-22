import React, { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import { isEmpty } from 'lodash';
import { FormattedMessage } from '@openedx/frontend-base';
import {
  ActionRow,
  Collapsible,
  Icon,
  IconButton,
  Sheet,
  TransitionReplace,
} from '@openedx/paragon';
import { ChevronLeft, ChevronRight, Close } from '@openedx/paragon/icons';
import VideoTranscriptAdditionalTranslationsSlot from '@src/slots/VideoTranscriptAdditionalTranslationsSlot';
import OrderTranscriptForm from './OrderTranscriptForm';
import messages from './messages';
import {
  useClearTranscriptPreferences,
  useUpdateTranscriptCredentials,
  useUpdateTranscriptPreferences,
  useVideosPageSettings,
} from '../data/apiHooks';

const TranscriptSettings = ({
  isTranscriptSettingsOpen,
  closeTranscriptSettings,
  courseId,
}) => {
  const { data: pageSettings } = useVideosPageSettings(courseId);
  const clearPreferencesMutation = useClearTranscriptPreferences(courseId);
  const updateCredentialsMutation = useUpdateTranscriptCredentials(courseId);
  const updatePreferencesMutation = useUpdateTranscriptPreferences(courseId);
  const {
    activeTranscriptPreferences,
    transcriptCredentials,
    videoTranscriptSettings,
    isAiTranslationsEnabled,
  } = pageSettings || {};
  const { transcriptionPlans } = videoTranscriptSettings || {};
  const [transcriptType, setTranscriptType] = useState(null);
  const [isAiTranslations, setIsAiTranslations] = useState(false);
  // Errors of the last attempt to save the transcript settings.
  const [errorMessages, setErrorMessages] = useState([]);

  useEffect(() => {
    if (isTranscriptSettingsOpen) {
      setErrorMessages([]);
    }
  }, [isTranscriptSettingsOpen]);

  const handleOrderTranscripts = async (data, provider) => {
    const noCredentials = isEmpty(transcriptCredentials) || data.apiKey;
    setErrorMessages([]);
    if (provider === 'order') {
      try {
        await clearPreferencesMutation.mutateAsync();
      } catch {
        setErrorMessages(['Failed to update order transcripts settings.']);
      }
    } else if (noCredentials) {
      try {
        await updateCredentialsMutation.mutateAsync({ ...data, provider, global: false });
      } catch {
        setErrorMessages([`Failed to update ${provider} credentials.`]);
      }
    } else {
      try {
        await updatePreferencesMutation.mutateAsync({ ...data, provider, global: false });
      } catch (error) {
        setErrorMessages([error.response?.data?.error || `Failed to update ${provider} transcripts settings.`]);
      }
    }
  };

  return (
    <Sheet
      className="transcript-settings-sheet"
      position="right"
      blocking
      show={isTranscriptSettingsOpen}
      onClose={closeTranscriptSettings}
    >
      <div>
        {!isAiTranslations && (
          <>
            <ActionRow>
              <TransitionReplace>
                {transcriptType ?
                  (
                    <IconButton
                      key="back-button"
                      size="sm"
                      iconAs={Icon}
                      src={ChevronLeft}
                      onClick={() => setTranscriptType(null)}
                      alt="back button to main transcript settings view"
                    />
                  ) :
                  (
                    <div key="title" className="h3">
                      <FormattedMessage {...messages.transcriptSettingsTitle} />
                    </div>
                  )}
              </TransitionReplace>
              <ActionRow.Spacer />
              <IconButton size="sm" iconAs={Icon} src={Close} onClick={closeTranscriptSettings} alt="close settings" />
            </ActionRow>
            <TransitionReplace>
              {transcriptType ?
                (
                  <div key="transcript-settings">
                    <OrderTranscriptForm
                      {...{
                        setTranscriptType,
                        transcriptType,
                        activeTranscriptPreferences,
                        transcriptCredentials,
                        closeTranscriptSettings,
                        handleOrderTranscripts,
                        transcriptionPlans,
                        errorMessages,
                      }}
                    />
                  </div>
                ) :
                (
                  <div key="transcript-type-selection" className="mt-3">
                    <Collapsible.Advanced
                      onOpen={() => setTranscriptType('order')}
                    >
                      <Collapsible.Trigger className="row m-0 justify-content-between align-items-center">
                        <FormattedMessage {...messages.orderTranscriptsTitle} />
                        <Icon src={ChevronRight} />
                      </Collapsible.Trigger>
                    </Collapsible.Advanced>
                  </div>
                )}
            </TransitionReplace>
          </>
        )}
        <TransitionReplace>
          <div data-testid="translations-component">
            <VideoTranscriptAdditionalTranslationsSlot
              setIsAiTranslations={setIsAiTranslations}
              closeTranscriptSettings={closeTranscriptSettings}
              courseId={courseId}
              transcriptType={transcriptType}
              isAiTranslationsEnabled={isAiTranslationsEnabled}
            />
          </div>
        </TransitionReplace>
      </div>
    </Sheet>
  );
};

TranscriptSettings.propTypes = {
  closeTranscriptSettings: PropTypes.func.isRequired,
  isTranscriptSettingsOpen: PropTypes.bool.isRequired,
  courseId: PropTypes.string.isRequired,
};

export default TranscriptSettings;
