import { FormattedMessage, useIntl } from '@edx/frontend-platform/i18n';
import { FileInput, useFileInput } from '@src/files-and-videos/generic';
import {
  ActionRow,
  Dropdown,
  Icon,
  IconButton,
  Button,
  Stack,
  Form,
  Col,
  Card,
} from '@openedx/paragon';
import { MoreHoriz } from '@openedx/paragon/icons';
import React, { useState } from 'react';
import { useField, FieldInputProps, FieldMetaProps, FieldHelperProps } from 'formik';
import type { AxiosResponse } from 'axios';
import TextField from '@src/editors/sharedComponents/TextField';
import { useAssetUpload } from '@src/editors/api';
import defaultMessages from './messages';

export interface FieldSaverArgs<T> {
  field: FieldInputProps<T>;
  meta: FieldMetaProps<T>;
  control: FieldHelperProps<T>;
  sourceFile: File;
  value: T;
}

export interface UploadWidgetProps<T = string> {
  id: string;
  label: string;
  supportedFileFormats?: string | string[] | Record<string, string[]>;
  urlFieldName: string;
  messages?: typeof defaultMessages;
  blockId: string;
  isLibrary: boolean;
  saveField?: (args: FieldSaverArgs<T>) => Promise<unknown>;
  setIsBusy?: (val: boolean) => void;
}

type LibraryAsset = { path: string; };
type CourseAsset = { asset: { portable_url: string; }; };

declare type AssetResponse = AxiosResponse<CourseAsset> | AxiosResponse<LibraryAsset>;

/** Widget for uploading a file to the course (or library block) file store for use in a block. * */
const UploadWidget = ({
  id,
  label,
  supportedFileFormats,
  urlFieldName,
  messages = defaultMessages,
  blockId,
  isLibrary,
  saveField,
  setIsBusy,
}: UploadWidgetProps<string>) => {
  const intl = useIntl();
  const [manualMode, setManualMode] = useState(false);
  const [urlField, urlFieldMeta, urlFieldControl] = useField(urlFieldName);
  const setSelectedRows = () => undefined;
  const setAddOpen = () => undefined;
  const mutation = useAssetUpload({ blockId, isLibrary });
  const saver = saveField ||
    ((args: FieldSaverArgs<string>) => void args.control.setValue(args.value));

  const onAddFile = (files: File[]) => {
    const file = files[0];
    // This needs to be adjustable eventually. See: https://github.com/openedx/frontend-app-authoring/issues/1661
    if (file.size > 20_000_000) {
      urlFieldControl.setError(intl.formatMessage(messages.fileTooLarge));
      return;
    }
    setIsBusy?.(true);
    mutation.mutateAsync(file).then((result: AssetResponse) => {
      let value: string;
      if (isLibrary) {
        // This will be a path like /static/something.pdf. Some post-processing in the LMS's views converts
        // the URL to the appropriate one after rendering the fragment.
        //
        // It is not clear how this would work in the case of a React-based student view.
        value = `/${(result.data as LibraryAsset).path}`;
      } else {
        value = (result.data as CourseAsset).asset.portable_url;
      }
      return saver({ field: urlField, meta: urlFieldMeta, control: urlFieldControl, sourceFile: file, value });
    }).catch((err) => {
      console.log('======Err was', err);
      urlFieldControl.setError(intl.formatMessage(messages.uploadError));
    }).finally(() => {
      mutation.reset();
      setIsBusy?.(false);
    });
  };
  const fileInput = useFileInput({ onAddFile, setSelectedRows, setAddOpen });

  const deriveFileName = (rawName: string) => {
    if (!rawName.trim()) {
      return intl.formatMessage(messages.emptyLabel);
    }
    const segments = rawName.split('/').reverse();
    const defaultName = intl.formatMessage(messages.defaultName);
    let segment = segments[0] || '';
    // Remove hash
    segment = segment.replace(/#.*/, '');
    // Remove query string
    segment = segment.replace(/[?].*/, '');
    // Remove LMS prefix data
    segment = segment.replace(/.*@/, '');
    return segment || defaultName;
  };

  // TODO: In cases where the blockId is not set, don't upload immediately, but find a way to do it post-save,
  // preventing the need for this dance.
  if (!blockId) {
    return (
      <Card className="bg-light-200">
        <Card.Section
          title={
            <div className="text-gray-500">
              {intl.formatMessage(messages.urlFieldLabel)}
            </div>
          }
        >
          <div className="d-flex justify-content-around text-gray-700 pb-4 x-small">
            {intl.formatMessage(messages.blockCreationWarning)}
          </div>
        </Card.Section>
      </Card>
    );
  }

  const fileHint = isLibrary ? messages.libraryFileHint : messages.courseFileHint;
  // State will always be reset by a 'finally' call after upload is completed. Success means we're waiting on
  // a callback to finish.
  const lockLoading = mutation.isPending || mutation.isSuccess;

  return (
    <Form.Group as={Col} controlId={id}>
      {manualMode && <TextField label={intl.formatMessage(messages.urlFieldLabel)} id={id} name="url" />}
      {!manualMode && (
        <>
          <Form.Label htmlFor={id}>{label}</Form.Label>
          <Form.Control.Feedback>
            <FormattedMessage {...fileHint} />
          </Form.Control.Feedback>
          <FileInput supportedFileFormats={supportedFileFormats} fileInput={fileInput} id={id} />
          <Stack gap={3}>
            <ActionRow className="border border-gray-300 rounded px-3 py-2">
              {lockLoading ? <FormattedMessage {...messages.uploading} /> : deriveFileName(urlField.value)}
              <ActionRow.Spacer />
              <Dropdown>
                <Dropdown.Toggle
                  id={`dropdown-toggle-with-iconbutton-${urlFieldName}-widget`}
                  as={IconButton}
                  src={MoreHoriz}
                  iconAs={Icon}
                  variant="primary"
                  alt={intl.formatMessage(messages.actionsDropdown)}
                />
                <Dropdown.Menu className="asset_download Action Menu">
                  <Dropdown.Item
                    key="asset-actions-replace"
                    onClick={fileInput.click}
                  >
                    <FormattedMessage {...messages.replaceFile} />
                  </Dropdown.Item>
                  <Dropdown.Item key="asset-actions-download" target="_blank" href={urlField.value}>
                    <FormattedMessage {...messages.downloadFile} />
                  </Dropdown.Item>
                  <Dropdown.Item
                    key="asset-actions-manual"
                    onClick={() => setManualMode(true)}
                  >
                    <FormattedMessage {...messages.manualUrl} />
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown>
            </ActionRow>
            {urlFieldMeta.error && <Form.Control.Feedback type="invalid">{urlFieldMeta.error}</Form.Control.Feedback>}
          </Stack>
        </>
      )}
      {manualMode && (
        <ActionRow>
          <Button onClick={() => setManualMode(false)}>
            <FormattedMessage {...messages.simpleMode} />
          </Button>
        </ActionRow>
      )}
    </Form.Group>
  );
};

export default UploadWidget;
