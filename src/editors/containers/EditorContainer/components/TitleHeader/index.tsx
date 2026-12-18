import React from 'react';

import { Icon, IconButton, Truncate } from '@openedx/paragon';
import { EditOutline } from '@openedx/paragon/icons';
import { useIntl, FormattedMessage } from '@edx/frontend-platform/i18n';

import { localTitleHooks, useDisplayTitle } from './hooks';
import messages from './messages';
import EditableHeader from './EditableHeader';

interface Props {
  isInitialized: boolean;
  /** Set while a save is in flight: a title change could no longer be part of it. */
  isEditDisabled?: boolean;
}

const LoadedTitleHeader = ({ isEditDisabled }: { isEditDisabled: boolean; }) => {
  const intl = useIntl();
  const title = useDisplayTitle();

  const {
    inputRef,
    isEditing,
    handleChange,
    handleKeyDown,
    localTitle,
    startEditing,
    cancelEdit,
    updateTitle,
  } = localTitleHooks();

  // While editing is locked the plain title is shown even mid-edit, so nothing
  // further can be typed into it.
  if (isEditing && !isEditDisabled) {
    return (
      <EditableHeader
        {...{
          inputRef,
          handleChange,
          handleKeyDown,
          localTitle,
          updateTitle,
          cancelEdit,
        }}
      />
    );
  }
  return (
    <div className="d-flex flex-row align-items-center mt-1">
      <Truncate.Deprecated>
        {title}
      </Truncate.Deprecated>
      <IconButton
        alt={intl.formatMessage(messages.editTitleLabel)}
        iconAs={Icon}
        className="mx-2"
        onClick={startEditing}
        disabled={isEditDisabled}
        size="sm"
        src={EditOutline}
      />
    </div>
  );
};

const TitleHeader = ({
  isInitialized,
  isEditDisabled = false,
}: Props) => {
  if (!isInitialized) { return <FormattedMessage {...messages.loading} />; }
  // Mounted only once the block has loaded, so the title it starts editing from is the saved one.
  return <LoadedTitleHeader isEditDisabled={isEditDisabled} />;
};
export default TitleHeader;
