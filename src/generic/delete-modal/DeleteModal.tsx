import { useId } from 'react';
import {
  ActionRow,
  Button,
  AlertModal,
} from '@openedx/paragon';
import { useIntl } from '@openedx/frontend-base';

import messages from './messages';
import LoadingButton from '@src/generic/loading-button';

interface DeleteModalProps {
  isOpen: boolean;
  close: () => void;
  category?: string;
  onDeleteSubmit: () => void | Promise<void>;
  title?: string;
  description?: React.ReactNode | React.ReactNode[];
  variant?: string;
  btnLabel?: string;
  icon?: React.ElementType;
  buttonVariant?: 'tertiary' | 'brand' | 'primary' | 'danger';
  cancelButtonVariant?: 'tertiary' | 'brand' | 'primary' | 'default';
  isPending?: boolean;
}

const DeleteModal = ({
  category = '',
  isOpen,
  close,
  onDeleteSubmit,
  title,
  description,
  variant = 'default',
  buttonVariant = 'danger',
  cancelButtonVariant = 'default',
  btnLabel,
  icon,
  isPending,
}: DeleteModalProps) => {
  const intl = useIntl();
  const descriptionId = useId();

  const modalTitle = title || intl.formatMessage(messages.title, { category });
  const modalDescription = description || intl.formatMessage(messages.description, { category });
  const defaultBtnLabel = btnLabel || intl.formatMessage(messages.deleteButton);

  return (
    <AlertModal
      title={modalTitle}
      isOpen={isOpen}
      onClose={close}
      variant={variant}
      icon={icon}
      isBlocking={isPending}
      footerNode={
        <ActionRow>
          <Button
            variant={cancelButtonVariant}
            disabled={isPending}
            aria-describedby={descriptionId}
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              close();
            }}
          >
            {intl.formatMessage(messages.cancelButton)}
          </Button>
          <LoadingButton
            onClick={async (e) => {
              e.preventDefault();
              e.stopPropagation();
              await onDeleteSubmit();
            }}
            variant={buttonVariant}
            label={defaultBtnLabel}
            isLoading={isPending}
            aria-describedby={descriptionId}
          />
        </ActionRow>
      }
    >
      <div id={descriptionId}>{modalDescription}</div>
    </AlertModal>
  );
};

export default DeleteModal;
