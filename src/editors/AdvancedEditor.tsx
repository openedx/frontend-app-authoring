import React, { useEffect } from 'react';
import { useIntl } from '@openedx/frontend-base';
import {
  ActionRow,
  Icon,
  IconButton,
  ModalDialog,
  ModalCloseButton,
  Stack,
  useToggle,
} from '@openedx/paragon';
import { Close, CloseFullscreen, OpenInFull } from '@openedx/paragon/icons';

import { ADVANCED_EDITOR_MIN_HEIGHT } from '@src/constants';
import { getCmsOrigin } from '@src/generic/hooks';

import { LibraryBlock } from '../library-authoring/LibraryBlock';
import { EditorModalWrapper } from './containers/EditorContainer';
import { ToastContext } from '../generic/toast-context';

import messages from './messages';
import CancelConfirmModal from './containers/EditorContainer/components/CancelConfirmModal';
import { IframeProvider } from '../generic/hooks/context/iFrameContext';

import editorModalWrapperMessages from './containers/EditorContainer/messages';

interface AdvancedEditorProps {
  usageKey: string;
  onCancel: () => void;
  /** Called when the block's own editor reports that it has saved. */
  onSave: () => void;
}

const AdvancedEditor = ({ usageKey, onCancel, onSave }: AdvancedEditorProps) => {
  const intl = useIntl();
  const { showToast } = React.useContext(ToastContext);
  const [isCancelConfirmOpen, openCancelConfirmModal, closeCancelConfirmModal] = useToggle(false);
  const [isFullscreen, , , toggleFullscreen] = useToggle(false);

  useEffect(() => {
    const handleIframeMessage = (event) => {
      if (event.origin !== getCmsOrigin()) {
        return;
      }

      if (event.data.type === 'xblock-event') {
        const { eventName, data } = event.data;

        if (eventName === 'cancel') {
          openCancelConfirmModal();
        } else if (eventName === 'save' && data.state === 'end') {
          onSave();
        } else if (eventName === 'error') {
          showToast(intl.formatMessage(messages.advancedEditorGenericError));
        }
      }
    };

    window.addEventListener('message', handleIframeMessage);

    return () => {
      window.removeEventListener('message', handleIframeMessage);
    };
  }, []);

  return (
    <>
      <EditorModalWrapper onClose={openCancelConfirmModal} fullscreen={isFullscreen}>
        <ModalDialog.Header>
          <ActionRow>
            <ModalDialog.Title>
              {intl.formatMessage(editorModalWrapperMessages.modalTitle)}
            </ModalDialog.Title>
            <ActionRow.Spacer />
            <Stack direction="horizontal" reversed gap={1}>
              <ModalCloseButton
                as={IconButton}
                src={Close}
                iconAs={Icon}
                alt={intl.formatMessage(messages.advancedEditorCloseButtonAlt)}
              />
              <IconButton
                src={isFullscreen ? CloseFullscreen : OpenInFull}
                iconAs={Icon}
                alt={intl.formatMessage(messages.advancedEditorFullscreenButtonAlt)}
                onClick={toggleFullscreen}
              />
            </Stack>
          </ActionRow>
        </ModalDialog.Header>
        <IframeProvider>
          <LibraryBlock
            usageKey={usageKey}
            view="studio_view"
            scrolling="yes"
            minHeight={ADVANCED_EDITOR_MIN_HEIGHT}
            fillContainer={isFullscreen}
          />
        </IframeProvider>
      </EditorModalWrapper>
      <CancelConfirmModal
        isOpen={isCancelConfirmOpen}
        closeCancelConfirmModal={closeCancelConfirmModal}
        onCloseEditor={onCancel}
      />
    </>
  );
};

export default AdvancedEditor;
