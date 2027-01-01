import { useIntl } from '@edx/frontend-platform/i18n';
import { Form } from '@openedx/paragon';
import { ToastContext } from '@src/generic/toast-context';
import { useContext } from 'react';
import messages from './messages';
import { useContentLibrary, useUpdateLibraryMetadata } from '../data/apiHooks';

type PublicReadToggleProps = {
  libraryId: string;
  canEditToggle: boolean;
};

const PublicReadToggle = ({ libraryId, canEditToggle }: PublicReadToggleProps) => {
  const { formatMessage } = useIntl();
  const { data: library } = useContentLibrary(libraryId);
  const { mutateAsync: updateLibrary, isPending } = useUpdateLibraryMetadata();
  const { showToast } = useContext(ToastContext);

  const submitToggle = async (nextValue: boolean) => {
    try {
      await updateLibrary({
        id: libraryId,
        allow_public_read: nextValue,
      });
      showToast(formatMessage(messages.publicReadToggleSuccess));
    } catch {
      showToast(
        formatMessage(messages.publicReadToggleDefaultError),
        {
          label: formatMessage(messages.publicReadToggleRetry),
          onClick: () => {
            void submitToggle(nextValue);
          },
        },
      );
    }
  };

  const onChangeToggle = async () => {
    await submitToggle(!library?.allowPublicRead);
  };

  return (
    <Form.Switch
      checked={library?.allowPublicRead}
      disabled={!canEditToggle || isPending}
      onChange={onChangeToggle}
      helperText={<span>{formatMessage(messages.publicReadToggleSubtext)}</span>}
    >
      {formatMessage(messages.publicReadToggleLabel)}
    </Form.Switch>
  );
};

export default PublicReadToggle;
