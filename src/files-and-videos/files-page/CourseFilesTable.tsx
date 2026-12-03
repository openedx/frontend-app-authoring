import { useIntl } from '@edx/frontend-platform/i18n';
import { CheckboxFilter } from '@openedx/paragon';
import { AgreementGated, UPLOAD_FILE_MAX_SIZE } from '@src/constants';
import { RequestStatus } from '@src/data/constants';
import {
  type CourseAsset,
  useAssetUsagePaths,
  useCourseAssets,
  useInvalidateAssetUsagePaths,
} from '@src/files-and-videos/files-page/data/apiHooks';
import FileInfoModalSidebar from '@src/files-and-videos/files-page/FileInfoModalSidebar';
import { useFilesPageContext } from '@src/files-and-videos/files-page/FilesPageContext';
import FileThumbnail from '@src/files-and-videos/files-page/FileThumbnail';
import FileValidationModal from '@src/files-and-videos/files-page/FileValidationModal';
import messages from '@src/files-and-videos/files-page/messages';
import { getAssetsLoadingStatus } from '@src/files-and-videos/files-page/requestStatus';
import {
  AccessColumn,
  ActiveColumn,
  FileTable,
  ThumbnailColumn,
} from '@src/files-and-videos/generic';
import { GatedComponentWrapper } from '@src/generic/agreement-gated-feature';
import { getFileSizeToClosestByte } from '@src/utils';
import React, { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useCourseUserPermissions } from '@src/authz/hooks';
import { getFilesPermissions } from '@src/authz/permissionHelpers';

/**
 * Puts the files in the order the user sorted them in. Files that were not there when they
 * sorted keep their place relative to the sorted ones: new uploads, which arrive at the top of
 * the list, come first, and files from pages that were still loading come last.
 */
const applyFileOrder = (assets: CourseAsset[], fileOrder: string[] | null): CourseAsset[] => {
  if (!fileOrder) {
    return assets;
  }
  const sortedIds = new Set(fileOrder);
  const assetsById = new Map(assets.map(asset => [asset.id, asset]));
  const leading: CourseAsset[] = [];
  const trailing: CourseAsset[] = [];
  let seenSorted = false;
  assets.forEach(asset => {
    if (sortedIds.has(asset.id)) {
      seenSorted = true;
    } else if (seenSorted) {
      trailing.push(asset);
    } else {
      leading.push(asset);
    }
  });
  const sorted = fileOrder.flatMap(id => {
    const asset = assetsById.get(id);
    return asset ? [asset] : [];
  });
  return [...leading, ...sorted, ...trailing];
};

export const CourseFilesTable = () => {
  const intl = useIntl();
  const { courseId } = useParams() as { courseId: string; };
  const {
    addFiles,
    overwriteFiles,
    deleteFile,
    lockFile,
    downloadFiles,
    resetErrors,
  } = useFilesPageContext();

  const assetsQuery = useCourseAssets(courseId);
  const loadingStatus = getAssetsLoadingStatus(assetsQuery);
  // The order the user sorted the files in, as a list of ids. Until they sort, the files keep the order Studio sent.
  const [fileOrder, setFileOrder] = useState<string[] | null>(null);

  // The file whose details are open, for its usage paths.
  const [usageAsset, setUsageAsset] = useState<{ id: string; displayName: string; } | null>(null);
  const usageQuery = useAssetUsagePaths(courseId, usageAsset?.id);
  const invalidateUsagePaths = useInvalidateAssetUsagePaths(courseId);
  let usagePathStatus: string = RequestStatus.SUCCESSFUL;
  if (usageQuery.isFetching || usageQuery.isPending) {
    usagePathStatus = RequestStatus.IN_PROGRESS;
  } else if (usageQuery.isError) {
    usagePathStatus = RequestStatus.FAILED;
  }
  const usageErrorMessages = usageQuery.isError && usageAsset
    ? [`Failed to get usage metrics for ${usageAsset.displayName}.`]
    : [];

  const {
    canCreateFiles,
    canDeleteFiles,
    canEditFiles,
  } = useCourseUserPermissions(courseId, getFilesPermissions(courseId));

  // The usage paths are derived from a query, so there is nothing to reset for them.
  const handleErrorReset = ({ errorType }) => resetErrors(errorType);
  const handleDeleteFile = (id) => deleteFile(id);
  const handleDownloadFile = (selectedRows) => downloadFiles(selectedRows);
  const handleAddFile = (files) => addFiles(files);
  const handleFileOverwrite = (close, files) => {
    overwriteFiles(files);
    close();
  };
  const handleLockFile = (fileId, locked) => lockFile(fileId, locked);
  const handleUsagePaths = (asset) => {
    // Studio is asked again every time the details of a file are opened.
    void invalidateUsagePaths(asset.id);
    setUsageAsset({ id: asset.id, displayName: asset.displayName });
  };
  const handleFileOrder = ({ newFileIdOrder }) => setFileOrder(newFileIdOrder);

  const thumbnailPreview = (props) => FileThumbnail(props);
  const infoModalSidebar = (asset) =>
    FileInfoModalSidebar({
      asset,
      handleLockedAsset: handleLockFile,
      canLockFile: canEditFiles,
    });

  // `useAssetUsagePaths()` writes the usage it fetches into the list, so the files carry it.
  const assets = useMemo(
    () => applyFileOrder(assetsQuery.data ?? [], fileOrder),
    [assetsQuery.data, fileOrder],
  );

  const data = {
    fileIds: assets.map(asset => asset.id),
    loadingStatus,
    usagePathStatus,
    usageErrorMessages,
    fileType: 'file',
  };
  const maxFileSize = UPLOAD_FILE_MAX_SIZE;

  const activeColumn = {
    id: 'activeStatus',
    Header: intl.formatMessage(messages.fileActiveColumn),
    accessor: 'activeStatus',
    Cell: ({ row }) => ActiveColumn({ row, pageLoadStatus: loadingStatus }),
    Filter: CheckboxFilter,
    filter: 'exactTextCase',
    filterChoices: [
      { name: intl.formatMessage(messages.activeCheckboxLabel), value: 'active' },
      { name: intl.formatMessage(messages.inactiveCheckboxLabel), value: 'inactive' },
    ],
  };
  const accessColumn = {
    id: 'lockStatus',
    Header: intl.formatMessage(messages.fileAccessColumn),
    accessor: 'lockStatus',
    Cell: ({ row }) => AccessColumn({ row }),
    Filter: CheckboxFilter,
    filterChoices: [
      { name: intl.formatMessage(messages.lockedCheckboxLabel), value: 'locked' },
      { name: intl.formatMessage(messages.publicCheckboxLabel), value: 'public' },
    ],
  };
  const thumbnailColumn = {
    id: 'thumbnail',
    Header: '',
    Cell: ({ row }) => ThumbnailColumn({ row, thumbnailPreview }),
  };
  const fileSizeColumn = {
    id: 'fileSize',
    Header: intl.formatMessage(messages.fileSizeColumn),
    accessor: 'fileSize',
    Cell: ({ row }) => {
      const { fileSize } = row.original;
      return getFileSizeToClosestByte(fileSize);
    },
  };

  const tableColumns = [
    { ...thumbnailColumn },
    {
      Header: intl.formatMessage(messages.fileNameColumn),
      accessor: 'displayName',
    },
    { ...fileSizeColumn },
    {
      Header: intl.formatMessage(messages.fileTypeColumn),
      accessor: 'wrapperType',
      Filter: CheckboxFilter,
      filter: 'includesValue',
      filterChoices: [
        {
          name: intl.formatMessage(messages.codeCheckboxLabel),
          value: 'code',
        },
        {
          name: intl.formatMessage(messages.imageCheckboxLabel),
          value: 'image',
        },
        {
          name: intl.formatMessage(messages.documentCheckboxLabel),
          value: 'document',
        },
        {
          name: intl.formatMessage(messages.audioCheckboxLabel),
          value: 'audio',
        },
        {
          name: intl.formatMessage(messages.otherCheckboxLabel),
          value: 'other',
        },
      ],
    },
    { ...activeColumn },
    { ...accessColumn },
  ];

  if (!courseId) {
    return null;
  }
  return (
    <GatedComponentWrapper gatingTypes={[AgreementGated.UPLOAD, AgreementGated.UPLOAD_FILES]}>
      <>
        <FileTable
          {...{
            courseId,
            data,
            handleAddFile,
            handleDeleteFile,
            handleDownloadFile,
            handleLockFile,
            handleUsagePaths,
            handleErrorReset,
            handleFileOrder,
            tableColumns,
            maxFileSize,
            thumbnailPreview,
            infoModalSidebar,
            files: assets,
            permissions: {
              canCreateFiles,
              canDeleteFiles,
              canEditFiles,
            },
          }}
        />
        <FileValidationModal {...{ handleFileOverwrite }} />
      </>
    </GatedComponentWrapper>
  );
};
