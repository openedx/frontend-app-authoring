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

export declare function getUploadConflicts(
  filesToUpload: File[],
  assets: { displayName: string; }[],
): [Record<string, File>, File[]];
