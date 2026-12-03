import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import PropTypes from 'prop-types';
import isEmpty from 'lodash/isEmpty';
import { useIntl } from '@edx/frontend-platform/i18n';
import {
  CardView,
  DataTable,
  Dropzone,
  TextFilter,
  useToggle,
} from '@openedx/paragon';

import { RequestStatus } from '../../data/constants';
import { sortFiles } from './utils';
import messages from './messages';

import InfoModal from './InfoModal';
import FileInput, { useFileInput } from './FileInput';
import {
  GalleryCard,
  TableActions,
  RowStatus,
  MoreInfoColumn,
  FilterStatus,
  Footer,
  TranscriptColumn,
} from './table-components';
import ApiStatusToast from './ApiStatusToast';
import DeleteConfirmationModal from './DeleteConfirmationModal';

const FileTable = ({
  files,
  data,
  handleAddFile,
  handleLockFile,
  handleDeleteFile,
  handleDownloadFile,
  handleUsagePaths,
  handleErrorReset,
  handleFileOrder,
  tableColumns,
  maxFileSize,
  thumbnailPreview,
  infoModalSidebar,
  infoModalContentUnderPreview = /** @type {(file: any) => React.ReactNode} */ (/* istanbul ignore next */ () => null),
  permissions = {
    canCreateFiles: true,
    canDeleteFiles: true,
    canEditFiles: true,
  },
  defaultView = 'list',
}) => {
  const intl = useIntl();
  const pageCount = Math.ceil(files.length / 50);
  const columnSizes = {
    xs: 12,
    sm: 6,
    md: 4,
    lg: 3,
    xl: 2,
  };
  const [isDeleteOpen, setDeleteOpen, setDeleteClose] = useToggle(false);
  const [isDownloadOpen, setDownloadOpen, setDownloadClose] = useToggle(false);
  const [isAssetInfoOpen, openAssetInfo, closeAssetinfo] = useToggle(false);
  const [isAddOpen, setAddOpen, setAddClose] = useToggle(false);
  const [selectedRows, setSelectedRows] = useState([]);
  const [isDeleteConfirmationOpen, openDeleteConfirmation, closeDeleteConfirmation] = useToggle(false);
  const [initialState, setInitialState] = useState({
    filters: [],
    hiddenColumns: [],
    pageIndex: 0,
    pageSize: 50,
    selectedRowIds: {},
    sortBy: [],
  });

  const {
    loadingStatus,
    usagePathStatus,
    usageErrorMessages,
    encodingsDownloadUrl,
    supportedFileFormats,
    fileType,
  } = data;
  const defaultCurrentView = (fileType === 'video' && localStorage.getItem('videosCurrentView')) ||
    (fileType === 'file' && localStorage.getItem('filesCurrentView')) || defaultView;
  const [currentView, setCurrentView] = useState(defaultCurrentView);

  useEffect(() => {
    if (!isEmpty(selectedRows) && Object.keys(selectedRows[0]).length > 0) {
      const updatedRows = [];
      selectedRows.forEach(row => {
        const currentFile = row.original;
        if (currentFile) {
          const [updatedFile] = files.filter(file => file.id === currentFile?.id);
          updatedRows.push({ original: updatedFile });
        }
      });
      setSelectedRows(updatedRows);
    }
  }, [files]);

  const fileInputControl = useFileInput({
    onAddFile: (uploads) => handleAddFile(uploads),
    setSelectedRows,
    setAddOpen,
  });
  const handleDropzoneAsset = ({ fileData, handleError }) => {
    try {
      const file = fileData.get('file');
      handleAddFile([file]);
    } catch (error) {
      handleError(error);
    }
  };

  const handleSort = (sortType) => {
    const newFileIdOrder = sortFiles(files, sortType);
    handleFileOrder({ newFileIdOrder, sortType });
  };

  const handleBulkDelete = () => {
    closeDeleteConfirmation();
    setDeleteOpen();
    handleErrorReset({ errorType: 'delete' });
    const fileIdsToDelete = selectedRows.map(row => row.original.id);
    fileIdsToDelete.forEach(id => handleDeleteFile(id));
  };

  const handleBulkDownload = useCallback(async (selectedFlatRows) => {
    handleErrorReset({ errorType: 'download' });
    setSelectedRows(selectedFlatRows);
    setDownloadOpen();
    handleDownloadFile(selectedFlatRows);
  }, []);

  const handleOpenDeleteConfirmation = (selectedFlatRows) => {
    setSelectedRows(selectedFlatRows);
    openDeleteConfirmation();
  };

  const handleOpenFileInfo = (original) => {
    handleErrorReset({ errorType: 'usageMetrics' });
    setSelectedRows([{ original }]);
    handleUsagePaths(original);
    openAssetInfo();
  };

  const headerActions = ({ selectedFlatRows }) => (
    <TableActions
      {...{
        selectedFlatRows,
        fileInputControl,
        encodingsDownloadUrl,
        handleSort,
        handleBulkDownload,
        handleOpenDeleteConfirmation,
        supportedFileFormats,
        fileType,
        setInitialState,
      }}
      permissions={{
        canCreateFiles: permissions.canCreateFiles,
        canDeleteFiles: permissions.canDeleteFiles,
        canEditFiles: permissions.canEditFiles,
      }}
    />
  );

  const fileCard = ({ className, original }) => (
    <GalleryCard
      {...{
        handleLockFile,
        handleBulkDownload,
        handleOpenDeleteConfirmation,
        handleOpenFileInfo,
        thumbnailPreview,
        className,
        original,
        fileType,
        permissions: {
          canEditFiles: permissions.canEditFiles,
          canDeleteFiles: permissions.canDeleteFiles,
        },
      }}
    />
  );

  const moreInfoColumn = {
    id: 'moreInfo',
    Header: '',
    Cell: ({ row }) =>
      MoreInfoColumn({
        row,
        handleLock: handleLockFile,
        handleBulkDownload,
        handleOpenFileInfo,
        handleOpenDeleteConfirmation,
        fileType,
        permissions: {
          canEditFiles: permissions.canEditFiles,
          canDeleteFiles: permissions.canDeleteFiles,
        },
      }),
  };

  const handleOpenFileInfoRef = useRef(handleOpenFileInfo);
  handleOpenFileInfoRef.current = handleOpenFileInfo;

  // Copy the caller's columns instead of mutating them. Memoized (with the ref above)
  // so the columns identity stays stable across re-renders: a new identity makes
  // DataTable reset its internal state.
  const columns = useMemo(() => {
    const cols = [...tableColumns];
    if (cols.filter(col => col.id === 'moreInfo').length !== 1) {
      cols.push({ ...moreInfoColumn });
    }
    const transcriptColIndex = cols.findIndex(col => col.id === 'transcriptStatus');
    if (transcriptColIndex !== -1) {
      cols[transcriptColIndex] = {
        ...cols[transcriptColIndex],
        Cell: ({ row }) => (
          <TranscriptColumn
            row={row}
            handleOpenFileInfo={(file) => handleOpenFileInfoRef.current(file)}
          />
        ),
      };
    }
    return cols;
  }, [tableColumns]);

  return (
    <div className="files-table">
      <DataTable
        isFilterable
        isLoading={loadingStatus === RequestStatus.IN_PROGRESS}
        isSortable
        isSelectable={permissions.canEditFiles || permissions.canDeleteFiles}
        isPaginated
        defaultColumnValues={{ Filter: TextFilter }}
        dataViewToggleOptions={{
          isDataViewToggleEnabled: true,
          onDataViewToggle: (val) => {
            if (fileType === 'video') {
              localStorage.setItem('videosCurrentView', val);
              setCurrentView(val);
            } else {
              // There's only 2 fileTypes currently being used i.e. video or file
              localStorage.setItem('filesCurrentView', val);
              setCurrentView(val);
            }
          },
          defaultActiveStateValue: defaultCurrentView,
          togglePlacement: 'left',
        }}
        initialState={initialState}
        tableActions={headerActions}
        bulkActions={headerActions}
        columns={columns}
        itemCount={files.length}
        pageCount={pageCount}
        data={files}
        FilterStatusComponent={FilterStatus}
        RowStatusComponent={RowStatus}
      >
        {permissions.canCreateFiles && isEmpty(files) && loadingStatus !== RequestStatus.IN_PROGRESS ?
          (
            <Dropzone
              data-testid="files-dropzone"
              accept={supportedFileFormats}
              onProcessUpload={handleDropzoneAsset}
              maxSize={maxFileSize}
              errorMessages={{
                invalidSize: intl.formatMessage(messages.fileSizeError),
                multipleDragged: 'Dropzone can only upload a single file.',
              }}
            />
          ) :
          (
            <div data-testid="files-data-table" className="bg-light-200">
              <DataTable.TableControlBar />
              <hr className="mb-5 border-light-700" />
              {currentView === 'card' && (
                <CardView
                  CardComponent={fileCard}
                  columnSizes={columnSizes}
                  selectionPlacement="left"
                  skeletonCardCount={6}
                />
              )}
              {currentView === 'list' && <DataTable.Table />}
              <DataTable.EmptyTable content={intl.formatMessage(messages.noResultsFoundMessage)} />
              <Footer />
            </div>
          )}

        <ApiStatusToast
          actionType={intl.formatMessage(messages.apiStatusDeletingAction)}
          selectedRowCount={selectedRows.length}
          isOpen={isDeleteOpen}
          setClose={setDeleteClose}
          setSelectedRows={setSelectedRows}
          fileType={fileType}
        />

        {fileType === 'file' && (
          <ApiStatusToast
            actionType={intl.formatMessage(messages.apiStatusAddingAction)}
            selectedRowCount={selectedRows.length}
            isOpen={isAddOpen}
            setClose={setAddClose}
            setSelectedRows={setSelectedRows}
            fileType={fileType}
          />
        )}

        <ApiStatusToast
          actionType={intl.formatMessage(messages.apiStatusDownloadingAction)}
          selectedRowCount={selectedRows.length}
          isOpen={isDownloadOpen}
          setClose={setDownloadClose}
          setSelectedRows={setSelectedRows}
          fileType={fileType}
        />

        <DeleteConfirmationModal
          {...{
            isDeleteConfirmationOpen,
            closeDeleteConfirmation,
            handleBulkDelete,
            selectedRows,
            fileType,
          }}
        />
      </DataTable>
      <FileInput key="generic-file-upload" fileInput={fileInputControl} supportedFileFormats={supportedFileFormats} />
      {!isEmpty(selectedRows) && (
        <InfoModal
          file={selectedRows[0].original}
          onClose={closeAssetinfo}
          isOpen={isAssetInfoOpen}
          thumbnailPreview={thumbnailPreview}
          usagePathStatus={usagePathStatus}
          error={usageErrorMessages}
          sidebar={infoModalSidebar}
          contentUnderPreview={infoModalContentUnderPreview(selectedRows[0].original)}
        />
      )}
    </div>
  );
};

FileTable.propTypes = {
  courseId: PropTypes.string.isRequired, // eslint-disable-line react/no-unused-prop-types
  files: PropTypes.arrayOf(PropTypes.shape({})),
  data: PropTypes.shape({
    fileIds: PropTypes.arrayOf(PropTypes.string).isRequired,
    loadingStatus: PropTypes.string.isRequired,
    usagePathStatus: PropTypes.string.isRequired,
    usageErrorMessages: PropTypes.arrayOf(PropTypes.string).isRequired,
    encodingsDownloadUrl: PropTypes.string,
    supportedFileFormats: PropTypes.shape({}),
    fileType: PropTypes.string.isRequired,
  }).isRequired,
  handleAddFile: PropTypes.func.isRequired,
  handleDeleteFile: PropTypes.func.isRequired,
  handleDownloadFile: PropTypes.func.isRequired,
  handleUsagePaths: PropTypes.func.isRequired,
  handleLockFile: PropTypes.func,
  handleErrorReset: PropTypes.func.isRequired,
  handleFileOrder: PropTypes.func.isRequired,
  tableColumns: PropTypes.arrayOf(PropTypes.shape({
    Header: PropTypes.string,
    accessor: PropTypes.string,
  })).isRequired,
  maxFileSize: PropTypes.number.isRequired,
  thumbnailPreview: PropTypes.func.isRequired,
  infoModalSidebar: PropTypes.func.isRequired,
  // Render function `(file) => ReactNode` shown in the info modal under the file preview.
  infoModalContentUnderPreview: PropTypes.func,
  permissions: PropTypes.shape({
    canCreateFiles: PropTypes.bool,
    canDeleteFiles: PropTypes.bool,
    canEditFiles: PropTypes.bool,
  }),
  // The view to show ('list' or 'card') when the user has not picked one yet.
  defaultView: PropTypes.string,
};

FileTable.defaultProps = {
  files: null,
  handleLockFile: () => {},
};

export default FileTable;
