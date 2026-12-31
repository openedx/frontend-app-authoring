import { Icon, IconButton, ModalCloseButton, Stack } from '@openedx/paragon';
import { Close, CloseFullscreen, OpenInFull } from '@openedx/paragon/icons';
import { useIntl } from '@edx/frontend-platform/i18n';

import messages from './messages';

interface ModalHeaderActionsProps {
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  closeDisabled?: boolean;
}

export const ModalHeaderActions = ({
  isFullscreen,
  onToggleFullscreen,
  closeDisabled = false,
}: ModalHeaderActionsProps) => {
  const intl = useIntl();

  return (
    <Stack direction="horizontal" gap={1}>
      <IconButton
        src={isFullscreen ? CloseFullscreen : OpenInFull}
        iconAs={Icon}
        alt={intl.formatMessage(messages.toggleFullscreen)}
        aria-pressed={isFullscreen}
        onClick={onToggleFullscreen}
      />
      <ModalCloseButton
        as={IconButton}
        iconAs={Icon}
        src={Close}
        alt={intl.formatMessage(messages.closeDialog)}
        disabled={closeDisabled}
        autoFocus
      />
    </Stack>
  );
};

export default ModalHeaderActions;
