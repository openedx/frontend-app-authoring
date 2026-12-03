import React from 'react';

import type { EditorImage } from '@src/editors/data/apiHooks';

/**
 * An image the user picked while creating a new block. The block does not exist yet, so the file cannot be
 * uploaded: it is shown from a temporary object URL, and uploaded to the new block when the editor saves.
 */
export interface PendingImage extends EditorImage {
  file: File;
}

interface PendingImagesContextValue {
  /** Keyed by file name, like the images in `useEditorImages()` */
  pendingImages: Record<string, PendingImage>;
  addPendingImage: (image: PendingImage) => void;
}

const noPendingImages: Record<string, PendingImage> = {};

const PendingImagesContext = React.createContext<PendingImagesContextValue>({
  pendingImages: noPendingImages,
  addPendingImage: /* istanbul ignore next */ () => {
    throw new Error('Picking an image for a new block needs <PendingImagesProvider>');
  },
});

/**
 * Holds the images picked while creating a new block, until the editor saves and uploads them. Mounted once per
 * editor, so nothing carries over to the next one.
 */
export const PendingImagesProvider: React.FC<{ children: React.ReactNode; }> = ({ children }) => {
  const [pendingImages, setPendingImages] = React.useState(noPendingImages);
  const addPendingImage = React.useCallback((image: PendingImage) => {
    setPendingImages((current) => ({ ...current, [image.id]: image }));
  }, []);
  const value = React.useMemo(() => ({ pendingImages, addPendingImage }), [pendingImages, addPendingImage]);
  return <PendingImagesContext.Provider value={value}>{children}</PendingImagesContext.Provider>;
};

/** The images picked while creating a new block. Outside a provider there are none. */
export const usePendingImages = () => React.useContext(PendingImagesContext);

/** A pending image for a picked file, shaped like an uploaded one so the image modals can show it. */
export const makePendingImage = (file: File): PendingImage => {
  const tempFileURL = URL.createObjectURL(file);
  return {
    displayName: file.name,
    url: tempFileURL,
    externalUrl: tempFileURL,
    portableUrl: tempFileURL,
    thumbnail: tempFileURL,
    id: file.name,
    locked: false,
    file,
  };
};
