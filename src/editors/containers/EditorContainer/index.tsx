import React from 'react';
import { flushSync } from 'react-dom';

import {
  ActionRow,
  Button,
  Icon,
  IconButton,
  ModalDialog,
  Spinner,
  Stack,
  Toast,
  useToggle,
} from '@openedx/paragon';
import { Close, CloseFullscreen, OpenInFull } from '@openedx/paragon/icons';
import { useIntl, FormattedMessage } from '@openedx/frontend-base';

import { parseErrorMsg } from '@src/library-authoring/add-content/AddContent';
import libraryMessages from '@src/library-authoring/add-content/messages';
import usePromptIfDirty from '@src/generic/promptIfDirty/usePromptIfDirty';
import { useIsEditorInitialized } from '@src/editors/data/apiHooks';

import { EditorComponent } from '../../EditorComponent';
import TitleHeader from './components/TitleHeader';
import * as hooks from './hooks';
import messages from './messages';

import './index.scss';
import CancelConfirmModal from './components/CancelConfirmModal';

interface WrapperProps {
  children: React.ReactNode;
}

export const EditorModalWrapper: React.FC<WrapperProps & { onClose: () => void; fullscreen?: boolean; }> = (
  {
    children,
    onClose,
    fullscreen = false,
  },
) => {
  const intl = useIntl();

  const title = intl.formatMessage(messages.modalTitle);
  return (
    <ModalDialog
      isOpen
      onClose={onClose}
      title={title}
      className="editor-modal"
      size={fullscreen ? 'fullscreen' : 'xl'}
      isOverflowVisible={false}
      hasCloseButton={false}
    >
      {children}
    </ModalDialog>
  );
};

export const EditorModalBody: React.FC<WrapperProps> = ({ children }) => (
  <ModalDialog.Body className="pb-0">{children}</ModalDialog.Body>
);

// eslint-disable-next-line react/jsx-no-useless-fragment
export const FooterWrapper: React.FC<WrapperProps> = ({ children }) => <>{children}</>;

interface Props extends EditorComponent {
  children: React.ReactNode;
  getContent: Function;
  isDirty: () => boolean;
  validateEntry?: Function | null;
  /**
   * Replaces this app's built-in save. Use it when the editor persists its own
   * content (GamesEditor saves through its block's own `save_settings` handler, say),
   * because the built-in path only knows how to build payloads for the block
   * types `html`, `problem`, `video` and `pdf`, and throws for anything else. `validateEntry`
   * still runs first and a falsy result still blocks the save. May return a
   * promise: the unsaved-changes prompt stays armed until it resolves, and a
   * rejection shows the save-failed message. Until it settles, Save is
   * disabled and further clicks are ignored, the title cannot be edited, and
   * Cancel and close are refused: the request cannot be taken back.
   *
   * Once it resolves, this sends the save event and calls `onSave` with what it
   * resolved to, unless the editor has gone away meanwhile. A rejection does
   * not call `onSave`. The editor does not close itself.
   */
  save?: (() => unknown) | null;
}

const EditorContainer: React.FC<Props> = ({
  children,
  getContent,
  isDirty,
  onCancel,
  onSave,
  validateEntry = null,
  save = null,
}) => {
  const intl = useIntl();
  // Set once the content is saved (on the built-in path, as soon as the save goes out), or once the author chooses to
  // leave without saving. The unsaved-changes prompt then stops firing. It is a ref, read when the page is about to
  // unload, because the host may leave the page from `onSave` or `onCancel` before any re-render.
  const doneRef = React.useRef(false);
  // False once this editor has unmounted. A `save` that resolves after that does not call `onSave`, because the host
  // may already show something else.
  const mountedRef = React.useRef(true);
  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);
  // Failure of a `save` override. The built-in path reports through its
  // mutation's state (`saveFailed`); the override has no such state.
  const [overrideSaveFailed, setOverrideSaveFailed] = React.useState(false);
  // A `save` override that has been called and not yet settled. The ref is
  // the guard (a double-click lands both clicks before any re-render); the
  // state is its rendered counterpart.
  const overrideSavingRef = React.useRef(false);
  const [overrideSaving, setOverrideSaving] = React.useState(false);
  const setOverridePending = (pending: boolean) => {
    overrideSavingRef.current = pending;
    setOverrideSaving(pending);
  };
  const isInitialized = useIsEditorInitialized();
  const { isCancelConfirmOpen, openCancelConfirmModal, closeCancelConfirmModal } = hooks.cancelConfirmModalToggle();
  const [isFullscreen, , , toggleFullscreen] = useToggle(false);
  const handleCancel = hooks.useHandleCancel(onCancel);
  const sendSaveEvent = hooks.useSendSaveEvent();
  const {
    handleSave,
    isCreating,
    saveFailed,
    clearSaveFailed,
    createFailed,
    createFailedError,
    clearCreateFailed,
  } = hooks.useBlockSave({
    getContent,
    validateEntry,
    onSave,
  });
  const disableSave = !isInitialized || overrideSaving || isCreating;

  const onSaveClick = async () => {
    // Safari, and Firefox on macOS, leave focus in a field when a button is
    // clicked, so a field that commits on blur (the title header does) would
    // keep its edit out of this save. Blur it first, as Chrome does on click.
    // Flushed, so the title it commits is rendered (and in
    // `useLatestBlockTitle()`) before the save reads it.
    const focused = document.activeElement;
    if (focused instanceof HTMLElement) {
      flushSync(() => focused.blur());
    }
    if (!save) {
      doneRef.current = true;
      handleSave();
      return;
    }
    // One save at a time. A second request would race the first: one of them
    // failing re-enables the editor while the other can still succeed and
    // close it.
    if (overrideSavingRef.current) {
      return;
    }
    // Same gate the built-in path applies (see `useBlockSave` in ./hooks).
    if (validateEntry && !validateEntry()) {
      return;
    }
    // Unlike the built-in path, not optimistic: the override may wait on
    // uploads before it sends anything, and leaving the page in that window
    // must still warn. It is marked saved before `onSave`, which may leave the page.
    setOverrideSaveFailed(false);
    setOverridePending(true);
    let result: unknown;
    try {
      result = await save();
    } catch {
      setOverrideSaveFailed(true);
      setOverridePending(false);
      return;
    }
    doneRef.current = true;
    setOverridePending(false);
    sendSaveEvent();
    if (mountedRef.current) {
      onSave(result);
    }
  };
  // Stops user from navigating away if they have unsaved changes.
  usePromptIfDirty(() => {
    // Do not block if cancel modal is used or data is saved.
    if (isCancelConfirmOpen || doneRef.current) {
      return false;
    }
    return isDirty();
  });

  const confirmCancelIfDirty = () => {
    // The override's request is out and cannot be taken back. Cancelling now
    // would let the author discard an editor whose content is about to be
    // persisted; let the save settle first.
    if (overrideSavingRef.current) {
      return;
    }
    if (isDirty()) {
      openCancelConfirmModal();
    } else {
      handleCancel();
    }
  };

  return (
    <EditorModalWrapper onClose={confirmCancelIfDirty} fullscreen={isFullscreen}>
      {createFailed && (
        <Toast show onClose={clearCreateFailed}>
          {parseErrorMsg(
            intl,
            createFailedError,
            libraryMessages.errorCreateMessageWithDetail,
            libraryMessages.errorCreateMessage,
          )}
        </Toast>
      )}
      {(saveFailed || overrideSaveFailed) && (
        <Toast
          show
          onClose={() => {
            setOverrideSaveFailed(false);
            clearSaveFailed();
          }}
        >
          {intl.formatMessage(messages.contentSaveFailed)}
        </Toast>
      )}
      <CancelConfirmModal
        isOpen={isCancelConfirmOpen}
        closeCancelConfirmModal={closeCancelConfirmModal}
        onCloseEditor={() => {
          doneRef.current = true;
          handleCancel();
          closeCancelConfirmModal();
        }}
      />
      <ModalDialog.Header className="shadow-sm zindex-10">
        <div className="d-flex flex-row justify-content-between">
          <ActionRow>
            <h2 className="h3 col pl-0">
              {
                /* The override reads the title once, when it sends. Locked from then
                  on, or a later edit would be dropped when the save lands. */
              }
              <TitleHeader isInitialized={isInitialized} isEditDisabled={overrideSaving} />
            </h2>
            <ActionRow.Spacer />
            <Stack direction="horizontal" reversed gap={1}>
              <IconButton
                src={Close}
                iconAs={Icon}
                onClick={confirmCancelIfDirty}
                alt={intl.formatMessage(messages.exitButtonAlt)}
                disabled={overrideSaving}
                autoFocus
              />
              <IconButton
                src={isFullscreen ? CloseFullscreen : OpenInFull}
                iconAs={Icon}
                alt={intl.formatMessage(messages.toggleFullscreenButtonLabel)}
                onClick={toggleFullscreen}
              />
            </Stack>
          </ActionRow>
        </div>
      </ModalDialog.Header>
      <EditorModalBody>
        {isInitialized && children}
      </EditorModalBody>
      <FooterWrapper>
        <ModalDialog.Footer className="shadow-sm">
          <ActionRow>
            <Button
              aria-label={intl.formatMessage(messages.cancelButtonAriaLabel)}
              variant="tertiary"
              onClick={confirmCancelIfDirty}
              disabled={overrideSaving}
            >
              <FormattedMessage {...messages.cancelButtonLabel} />
            </Button>
            <Button
              aria-label={intl.formatMessage(messages.saveButtonAriaLabel)}
              onClick={onSaveClick}
              disabled={disableSave}
            >
              {disableSave
                ? <Spinner animation="border" className="mr-3" />
                : <FormattedMessage {...messages.saveButtonLabel} />}
            </Button>
          </ActionRow>
        </ModalDialog.Footer>
      </FooterWrapper>
    </EditorModalWrapper>
  );
};

export default EditorContainer;
