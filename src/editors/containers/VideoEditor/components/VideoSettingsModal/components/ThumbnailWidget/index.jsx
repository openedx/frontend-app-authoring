import React from 'react';
import {
  FormattedMessage,
  useIntl,
} from '@edx/frontend-platform/i18n';
import {
  Image,
  Stack,
  Button,
  Icon,
  IconButtonWithTooltip,
  Alert,
} from '@openedx/paragon';
import { DeleteOutline, FileUpload } from '@openedx/paragon/icons';

import { useEditorContext } from '@src/editors/EditorContext';
import { useVideoFeatures } from '@src/editors/data/apiHooks';
import { isEdxVideo } from '@src/editors/data/services/cms/api';

import CollapsibleFormWidget from '@src/editors/sharedComponents/CollapsibleFormWidget/CollapsibleFormWidget';
import { FileInput } from '@src/editors/sharedComponents/FileInput';
import ErrorAlert from '@src/editors/sharedComponents/ErrorAlerts/ErrorAlert';
import { ErrorContext } from '@src/editors/containers/VideoEditor/hooks';
import { useVideoEditor } from '@src/editors/containers/VideoEditor/VideoEditorContext';
import messages from './messages';
import * as hooks from './hooks';
import { acceptedImgKeys } from './constants';

/**
 * Collapsible Form widget controlling video thumbnail
 */
const ThumbnailWidget = () => {
  const intl = useIntl();
  const { isLibrary } = useEditorContext();
  const { state: { thumbnail, videoId }, updateField, uploadThumbnail } = useVideoEditor();
  const allowThumbnailUpload = useVideoFeatures().data?.allowThumbnailUpload;
  const [error] = React.useContext(ErrorContext).thumbnail;
  const imgRef = React.useRef();
  const [thumbnailSrc, setThumbnailSrc] = React.useState(thumbnail);
  const { fileSizeError } = hooks.fileSizeError();
  const fileInput = hooks.fileInput({
    setThumbnailSrc,
    imgRef,
    fileSizeError,
    updateField,
    uploadThumbnail,
  });
  const edxVideo = isEdxVideo(videoId);
  const deleteThumbnail = hooks.deleteThumbnail({ updateField, uploadThumbnail });
  const getSubtitle = () => {
    if (edxVideo) {
      if (thumbnail) {
        return intl.formatMessage(messages.yesSubtitle);
      }
      return intl.formatMessage(messages.noneSubtitle);
    }
    return intl.formatMessage(messages.unavailableSubtitle);
  };
  return (!isLibrary && edxVideo ?
    (
      <CollapsibleFormWidget
        fontSize="x-small"
        isError={Object.keys(error).length !== 0}
        title={intl.formatMessage(messages.title)}
        subtitle={getSubtitle()}
      >
        <ErrorAlert
          dismissError={fileSizeError.dismiss}
          hideHeading
          isError={fileSizeError.show}
        >
          <FormattedMessage {...messages.fileSizeError} />
        </ErrorAlert>
        {!allowThumbnailUpload && (
          <Alert variant="light">
            <FormattedMessage {...messages.unavailableMessage} />
          </Alert>
        )}
        {thumbnail ?
          (
            <Stack direction="horizontal" gap={3}>
              <Image
                thumbnail
                fluid
                className="w-75"
                ref={imgRef}
                src={thumbnailSrc || thumbnail}
                alt={intl.formatMessage(messages.thumbnailAltText)}
              />
              {allowThumbnailUpload && (
                <IconButtonWithTooltip
                  tooltipPlacement="top"
                  tooltipContent={intl.formatMessage(messages.deleteThumbnail)}
                  iconAs={Icon}
                  src={DeleteOutline}
                  onClick={deleteThumbnail}
                />
              )}
            </Stack>
          ) :
          (
            <Stack gap={4}>
              <div className="text-center">
                <FormattedMessage {...messages.addThumbnail} />
                <div className="text-primary-300">
                  <FormattedMessage {...messages.aspectRequirements} />
                </div>
              </div>
              <FileInput fileInput={fileInput} acceptedFiles={Object.values(acceptedImgKeys).join()} />
              <Button
                className="text-primary-500 font-weight-bold justify-content-start pl-0"
                size="sm"
                iconBefore={FileUpload}
                onClick={fileInput.click}
                variant="link"
                disabled={!allowThumbnailUpload}
              >
                <FormattedMessage {...messages.uploadButtonLabel} />
              </Button>
            </Stack>
          )}
      </CollapsibleFormWidget>
    ) :
    null);
};

export default ThumbnailWidget;
