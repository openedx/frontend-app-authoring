import { useEditorContext } from '@src/editors/EditorContext';
import { useUploadVideo as useUploadVideoMutation } from '@src/editors/data/apiHooks';
import { useNavigateTo } from '@src/editors/hooks';

/**
 * What to do once a video is uploaded (or a URL entered): call `onUpload` if given, or else open the video editor
 * on the new video, with `navigateTo` (from `useNavigateTo()`).
 */
export const postUploadRedirect = (
  { learningContextId, blockId, navigateTo },
  uploadType = 'selectedVideoUrl',
  onUpload = null,
) => {
  if (onUpload) {
    return (videoUrl) => {
      onUpload(videoUrl, learningContextId, blockId);
    };
  }
  return (videoUrl) => navigateTo(`/course/${learningContextId}/editor/video/${blockId}?${uploadType}=${videoUrl}`);
};

export const useOnVideoUpload = (uploadType, onUpload) => {
  const { learningContextId, blockId } = useEditorContext();
  const navigateTo = useNavigateTo();
  return postUploadRedirect({ learningContextId, blockId, navigateTo }, uploadType, onUpload);
};

/**
 * Returns a function that uploads video files: it registers them with the course, then PUTs each file to the URL the
 * course returns for it, and calls `postUploadRedirect` with each uploaded video's id.
 * `onUploadError(true)` is called if registering the upload fails, and
 * `onUploadError(false)` when the next upload starts.
 */
export const useUploadVideo = ({ onUploadError } = {}) => {
  const { mutateAsync } = useUploadVideoMutation();
  return ({ supportedFiles, setLoadSpinner, postUploadRedirect: onUploaded }) => {
    const data = {
      files: supportedFiles.map((file) => {
        const fileData = file.get('file');
        return {
          file_name: fileData.name,
          content_type: fileData.type,
        };
      }),
    };
    setLoadSpinner(true);
    onUploadError?.(false);
    mutateAsync(data).then(
      async ({ files }) => {
        await Promise.all(
          Object.values(files).map(async (fileObj) => {
            const fileName = fileObj.file_name;
            const edxVideoId = fileObj.edx_video_id;
            const uploadUrl = fileObj.upload_url;
            const uploadFile = supportedFiles.find((file) => file.get('file').name === fileName);
            if (!uploadFile) {
              // eslint-disable-next-line no-console
              console.error(`Could not find file object with name "${fileName}" in supportedFiles array.`);
              return;
            }
            const file = uploadFile.get('file');
            await fetch(uploadUrl, {
              method: 'PUT',
              headers: {
                'Content-Disposition': `attachment; filename="${file.name}"`,
                'Content-Type': file.type,
              },
              multipart: false,
              body: file,
            })
              .then((resp) => {
                if (!resp.ok) {
                  throw new Error('Failed to connect with server');
                }
                onUploaded(edxVideoId);
              })
              // eslint-disable-next-line no-console
              .catch((error) => console.error('Error uploading file:', error));
          }),
        );
        setLoadSpinner(false);
      },
      // As before, the spinner stays on when registering the upload fails.
      () => onUploadError?.(true),
    );
  };
};

export const useHistoryGoBack = () => (() => window.history.back());

export default {
  postUploadRedirect,
  useOnVideoUpload,
  useUploadVideo,
  useHistoryGoBack,
};
