import React from 'react';
import { FormattedMessage, useIntl } from '@edx/frontend-platform/i18n';
import { Card } from '@openedx/paragon';
import PropTypes from 'prop-types';
import BaseModal from '@src/editors/sharedComponents/BaseModal';
import Button from '@src/editors/sharedComponents/Button';
import { ProblemTypeKeys } from '@src/editors/data/constants/problem';
import messages from '../messages';
import { handleConfirmEditorSwitch } from '../hooks';
import { useProblemEditorContext } from '../../ProblemEditorContext';
import { useProblemState } from '../../../../ProblemStateContext';

const SwitchEditorCard = ({
  editorType,
  problemType,
}) => {
  const intl = useIntl();
  const [isConfirmOpen, setConfirmOpen] = React.useState(false);
  const { switchEditor } = useProblemState();
  const { editorRef } = useProblemEditorContext();
  if (problemType === ProblemTypeKeys.ADVANCED) { return null; }

  return (
    <Card className="border border-light-700 shadow-none">
      <BaseModal
        isOpen={isConfirmOpen}
        close={() => {
          setConfirmOpen(false);
        }}
        title={intl.formatMessage(messages[`ConfirmSwitchMessageTitle-${editorType}`])}
        confirmAction={
          <Button
            onClick={() =>
              handleConfirmEditorSwitch({
                switchEditor: () => switchEditor(editorType, editorRef),
                setConfirmOpen,
              })}
            variant="primary"
          >
            <FormattedMessage {...messages[`ConfirmSwitchButtonLabel-${editorType}`]} />
          </Button>
        }
        size="md"
      >
        <FormattedMessage {...messages[`ConfirmSwitchMessage-${editorType}`]} />
      </BaseModal>
      <Button
        className="my-3 ml-2 py-0"
        variant="link"
        size="sm"
        onClick={() => {
          setConfirmOpen(true);
        }}
      >
        <FormattedMessage {...messages[`SwitchButtonLabel-${editorType}`]} />
      </Button>
    </Card>
  );
};

SwitchEditorCard.propTypes = {
  problemType: PropTypes.string.isRequired,
  editorType: PropTypes.string.isRequired,
};

export default SwitchEditorCard;
