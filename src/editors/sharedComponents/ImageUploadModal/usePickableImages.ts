import { useMemo } from 'react';

import { useEditorImages, type EditorImage } from '@src/editors/data/apiHooks';
import { usePendingImages } from './PendingImagesContext';

const noImages: Record<string, EditorImage> = {};

/**
 * The images to offer in an editor's image picker (the `images` prop of `TinyMceWidget` and the fields built on it):
 * the ones on the server, plus any picked while creating this block, keyed the way `app.images` was. Stable between
 * renders, since `TinyMceWidget` reloads its list when it changes.
 */
export const usePickableImages = (): Record<string, EditorImage> => {
  const { data } = useEditorImages();
  const { pendingImages } = usePendingImages();
  const serverImages = data?.images ?? noImages;
  return useMemo(() => ({ ...serverImages, ...pendingImages }), [serverImages, pendingImages]);
};
