import { useIntl } from '@edx/frontend-platform/i18n';
import {
  ActionRow,
  Button,
  CheckboxFilter,
  useToggle,
} from '@openedx/paragon';
import { AgreementGated } from '@src/constants';
import { RequestStatus } from '@src/data/constants';
import {
  ActiveColumn,
  FileTable,
  StatusColumn,
  ThumbnailColumn,
  TranscriptColumn,
} from '@src/files-and-videos/generic';
import FILES_AND_UPLOAD_TYPE_FILTERS from '@src/files-and-videos/generic/constants';
import {
  getVideosPageLoadStatus,
  useCourseVideos,
  useRefreshVideoUsage,
  useVideosPageSettings,
  useVideosUsage,
  useVideoUsage,
  type Video,
  type VideoUsage,
} from '@src/files-and-videos/videos-page/data/apiHooks';
import { getFormattedDuration, resampleFile } from '@src/files-and-videos/videos-page/data/utils';
import VideoInfoModalSidebar from '@src/files-and-videos/videos-page/info-sidebar';
import InfoTab from '@src/files-and-videos/videos-page/info-sidebar/InfoTab';
import messages from '@src/files-and-videos/videos-page/messages';
import TranscriptSettings from '@src/files-and-videos/videos-page/transcript-settings';
import UploadModal from '@src/files-and-videos/videos-page/upload-modal';
import VideoThumbnail from '@src/files-and-videos/videos-page/VideoThumbnail';
import { useVideosPageContext } from '@src/files-and-videos/videos-page/VideosPageContext';
import { useVideoUploadContext } from '@src/files-and-videos/videos-page/VideoUploadContext';
import { GatedComponentWrapper } from '@src/generic/agreement-gated-feature';
import React, { useEffect, useMemo, useState } from 'react';

const noVideos: Video[] = [];

/** Put the videos in the order the user sorted them by. Videos added since then come first. */
const sortVideos = (videos: Video[], order: string[] | null) => {
  if (!order) {
    return videos;
  }
  const videosById = new Map(videos.map(video => [video.id, video]));
  const sorted = order.map(id => videosById.get(id)).filter((video): video is Video => !!video);
  const sortedIds = new Set(order);
  return [...videos.filter(video => !sortedIds.has(video.id)), ...sorted];
};

const withUsage = (video: Video, usage?: VideoUsage): Video => {
  if (!usage) {
    return video;
  }
  return {
    ...video,
    usageLocations: usage.usageLocations,
    activeStatus: usage.usageLocations?.length > 0 ? 'active' : 'inactive',
  };
};

export const CourseVideosTable = () => {
  const intl = useIntl();
  const {
    courseId,
    deleteVideo,
    addThumbnail,
    downloadVideos,
    resetErrors,
  } = useVideosPageContext();
  const {
    uploadData,
    uploadCount,
    addStatus: addVideoStatus,
    uploadVideos,
    cancelUploads,
    markUploadsFailed,
  } = useVideoUploadContext();
  const [
    isTranscriptSettingsOpen,
    openTranscriptSettings,
    closeTranscriptSettings,
  ] = useToggle(false);
  const [
    isUploadTrackerOpen,
    openUploadTracker,
    closeUploadTracker,
  ] = useToggle(false);

  const videosQuery = useCourseVideos(courseId);
  const videos = videosQuery.data ?? noVideos;
  const { data: pageSettings = {} } = useVideosPageSettings(courseId);
  const videoIds = useMemo(() => videos.map(video => video.id), [videos]);
  const { usageById, isPending: isUsagePending } = useVideosUsage(courseId, videoIds);

  // While the usage of the videos loads, the list is only partially loaded.
  let loadingStatus: string = getVideosPageLoadStatus(videosQuery);
  if (loadingStatus === RequestStatus.SUCCESSFUL && isUsagePending) {
    loadingStatus = RequestStatus.PARTIAL;
  }

  const [videoOrder, setVideoOrder] = useState<string[] | null>(null);
  const files = useMemo(
    () => sortVideos(videos, videoOrder).map(video => withUsage(video, usageById[video.id])),
    [videos, videoOrder, usageById],
  );

  // The video whose details are open, for the usage shown in the info modal.
  const [usageVideo, setUsageVideo] = useState<{ id: string; displayName: string; } | null>(null);
  const usageQuery = useVideoUsage(courseId, usageVideo?.id);
  const refreshVideoUsage = useRefreshVideoUsage(courseId);
  let usagePathStatus = '';
  if (usageVideo) {
    if (usageQuery.isFetching) {
      usagePathStatus = RequestStatus.IN_PROGRESS;
    } else if (usageQuery.isError) {
      usagePathStatus = RequestStatus.FAILED;
    } else if (usageQuery.isSuccess) {
      usagePathStatus = RequestStatus.SUCCESSFUL;
    } else {
      usagePathStatus = RequestStatus.IN_PROGRESS;
    }
  }
  const usageErrorMessages = usageVideo && usageQuery.isError
    ? [`Failed to get usage metrics for ${usageVideo.displayName}.`]
    : [];

  useEffect(() => {
    window.onbeforeunload = () => {
      markUploadsFailed();
      if (addVideoStatus === RequestStatus.IN_PROGRESS) {
        return '';
      }
      return undefined;
    };
    switch (addVideoStatus) {
      case RequestStatus.IN_PROGRESS:
        openUploadTracker();
        break;
      case RequestStatus.SUCCESSFUL:
        setTimeout(() => closeUploadTracker(), 500);
        break;
      case RequestStatus.FAILED:
        setTimeout(() => closeUploadTracker(), 500);
        break;
      default:
        closeUploadTracker();
        break;
    }
  }, [addVideoStatus]);

  const {
    isVideoTranscriptEnabled,
    encodingsDownloadUrl,
    videoUploadMaxFileSize,
    videoSupportedFileFormats,
    videoImageSettings,
  } = pageSettings;

  const supportedFileFormats = {
    'video/*': videoSupportedFileFormats || FILES_AND_UPLOAD_TYPE_FILTERS.video,
  };
  const handleUploadCancel = () => cancelUploads();
  const handleErrorReset = (error: { errorType: string; }) => resetErrors(error);
  const handleAddFile = (newFiles: File[]) => uploadVideos(newFiles);
  const handleDeleteFile = (id: string) => deleteVideo(id);
  const handleDownloadFile = (selectedRows) => downloadVideos(selectedRows);
  const handleUsagePaths = (video: Video) => {
    setUsageVideo({ id: video.id, displayName: video.displayName });
    // eslint-disable-next-line @typescript-eslint/no-floating-promises
    refreshVideoUsage(video.id);
  };
  const handleFileOrder = ({ newFileIdOrder }: { newFileIdOrder: string[]; }) => {
    setVideoOrder(newFileIdOrder);
  };
  const handleAddThumbnail = (file: File, videoId: string) =>
    resampleFile({
      file,
      videoId,
      addVideoThumbnail: ({ file: thumbnailFile, videoId: id }) => addThumbnail(thumbnailFile, id),
    });

  const data = {
    supportedFileFormats,
    encodingsDownloadUrl,
    fileIds: files.map(video => video.id),
    loadingStatus,
    usagePathStatus,
    usageErrorMessages,
    fileType: 'video',
  };
  const thumbnailPreview = (props) =>
    VideoThumbnail({
      ...props,
      pageLoadStatus: loadingStatus,
      handleAddThumbnail,
      videoImageSettings,
    });
  const infoModalSidebar = (video) => <VideoInfoModalSidebar video={video} />;
  const infoModalContentUnderPreview = (video) => <InfoTab video={video} />;
  const maxFileSize = Number(videoUploadMaxFileSize) * 1073741824;
  const transcriptColumn = {
    id: 'transcriptStatus',
    Header: 'Transcript',
    accessor: 'transcriptStatus',
    Cell: ({ row }) => TranscriptColumn({ row }),
    Filter: CheckboxFilter,
    filter: 'exactTextCase',
    filterChoices: [
      {
        name: intl.formatMessage(messages.transcribedCheckboxLabel),
        value: 'transcribed',
      },
      {
        name: intl.formatMessage(messages.notTranscribedCheckboxLabel),
        value: 'notTranscribed',
      },
    ],
  };
  const activeColumn = {
    id: 'activeStatus',
    Header: 'Active',
    accessor: 'activeStatus',
    Cell: ({ row }) => ActiveColumn({ row, pageLoadStatus: loadingStatus }),
    Filter: CheckboxFilter,
    filter: 'exactTextCase',
    filterChoices: [
      { name: intl.formatMessage(messages.activeCheckboxLabel), value: 'active' },
      { name: intl.formatMessage(messages.inactiveCheckboxLabel), value: 'inactive' },
    ],
  };
  const durationColumn = {
    id: 'duration',
    Header: 'Video length',
    accessor: 'duration',
    Cell: ({ row }) => {
      const { duration } = row.original;
      return getFormattedDuration(duration);
    },
  };
  const processingStatusColumn = {
    id: 'status',
    Header: 'Status',
    accessor: 'status',
    Cell: ({ row }) => StatusColumn({ row }),
    Filter: CheckboxFilter,
    filterChoices: [
      { name: intl.formatMessage(messages.processingCheckboxLabel), value: 'Processing' },

      { name: intl.formatMessage(messages.failedCheckboxLabel), value: 'Failed' },
    ],
  };
  const videoThumbnailColumn = {
    id: 'courseVideoImageUrl',
    Header: '',
    Cell: ({ row }) => ThumbnailColumn({ row, thumbnailPreview }),
  };
  const tableColumns = [
    { ...videoThumbnailColumn },
    {
      Header: 'File name',
      accessor: 'clientVideoId',
    },
    { ...durationColumn },
    { ...transcriptColumn },
    { ...activeColumn },
    { ...processingStatusColumn },
  ];

  return (
    <GatedComponentWrapper gatingTypes={[AgreementGated.UPLOAD, AgreementGated.UPLOAD_VIDEOS]}>
      <>
        <ActionRow>
          <ActionRow.Spacer />
          {isVideoTranscriptEnabled ?
            (
              <Button
                variant="link"
                size="sm"
                onClick={openTranscriptSettings}
              >
                {intl.formatMessage(messages.transcriptSettingsButtonLabel)}
              </Button>
            ) :
            null}
        </ActionRow>
        {loadingStatus !== RequestStatus.FAILED && (
          <>
            {isVideoTranscriptEnabled && (
              <TranscriptSettings
                {...{
                  isTranscriptSettingsOpen,
                  closeTranscriptSettings,
                  courseId,
                }}
              />
            )}
            <FileTable
              {...{
                courseId,
                data,
                handleAddFile,
                handleDeleteFile,
                handleDownloadFile,
                handleUsagePaths,
                handleErrorReset,
                handleFileOrder,
                tableColumns,
                maxFileSize,
                thumbnailPreview,
                infoModalSidebar,
                infoModalContentUnderPreview,
                files,
              }}
            />
          </>
        )}
        <UploadModal
          {...{
            isUploadTrackerOpen,
            currentUploadingIdsRef: { uploadData, uploadCount },
            handleUploadCancel,
            addVideoStatus,
          }}
        />
      </>
    </GatedComponentWrapper>
  );
};
