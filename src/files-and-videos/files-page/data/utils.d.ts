import type React from 'react';

interface FileFields {
  id: string;
  displayName: string;
  contentType: string;
  locked: boolean;
  thumbnail?: string | null;
  externalUrl?: string;
  usageLocations: unknown[];
  [key: string]: unknown;
}

export interface RawFile extends FileFields {
  dateAdded: string;
}

// Not `Omit<RawFile, 'dateAdded'>`: `Omit` on a type with an index signature drops the named fields.
export interface UpdatedFile extends FileFields {
  wrapperType: string;
  lockStatus: string;
  activeStatus: string;
  dateAdded: number;
}

export declare function updateFileValues(files: RawFile[]): UpdatedFile[];

interface FilePreviewFields {
  thumbnail?: string | null;
  wrapperType?: string | null;
  contentType?: string | null;
  externalUrl?: string | null;
}

export declare function hasImagePreview(file: FilePreviewFields): boolean;

export declare function getSrc(file: FilePreviewFields): string | React.ComponentType;

/** A file to upload that would replace another file. */
export interface UploadConflict {
  file: File;
  /** The display name of the file that would be replaced. It can differ from the new file's name. */
  existingDisplayName: string;
}

export declare function getUploadConflicts(
  filesToUpload: File[],
  checks: { assetKey: string; existingDisplayName: string | null; }[],
): [UploadConflict[], File[]];
