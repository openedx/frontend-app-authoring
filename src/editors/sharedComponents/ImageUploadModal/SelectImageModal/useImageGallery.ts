import { useEditorContext } from '@src/editors/EditorContext';
import { useEditorImages, useUploadAsset, type EditorImage } from '@src/editors/data/apiHooks';
import { makePendingImage, usePendingImages } from '../PendingImagesContext';

interface UploadImageArgs {
  file: File;
  setSelection: (image: EditorImage) => void;
}

/**
 * The server side of the image picker: request status, paging and uploading.
 */
export const useImageGallery = () => {
  const { isLibrary, shouldCreateBlock } = useEditorContext();
  const images = useEditorImages();
  const upload = useUploadAsset();
  const { addPendingImage } = usePendingImages();

  /**
   * Uploads the file and selects the uploaded image. While creating a block there is nowhere to upload it to yet,
   * so it is kept as a pending image, uploaded when the editor saves.
   */
  const uploadImage = ({ file, setSelection }: UploadImageArgs) => {
    if (shouldCreateBlock) {
      const pendingImage = makePendingImage(file);
      setSelection(pendingImage);
      addPendingImage(pendingImage);
      return;
    }
    // A failure shows through `isUploadError`.
    upload.mutateAsync(file).then(setSelection, () => {});
  };

  return {
    isLibrary,
    // Like the old `isFinished` for `fetchImages`, this is false while the next page loads, and while creating a
    // block (nothing to fetch).
    isLoaded: (images.isSuccess || images.isError) && !images.isFetchingNextPage,
    isFetchError: images.isError,
    isUploadError: upload.isError,
    imageCount: images.data?.imageCount ?? 0,
    // The gallery passes the page number it wants; the query tracks that itself. A failure shows through
    // `isFetchError`.
    fetchNextPage: () => {
      void images.fetchNextPage(); // eslint-disable-line no-void
    },
    uploadImage,
  };
};
