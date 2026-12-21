import { authoringKey } from '@src/queryClient';

export interface CreateLibraryBackupResponse {
  task_id: string;
}

export interface GetLibraryBackupStatusResponse {
  state: LibraryBackupStatus;
  url: string;
}

export enum LibraryBackupStatus {
  Pending = 'Pending',
  Succeeded = 'Succeeded',
  Exporting = 'Exporting',
  Failed = 'Failed',
}

export const libraryBackupQueryKeys = {
  all: authoringKey('library-v2-backup'),
  backupStatus: (libraryId: string, taskId: string) => [...libraryBackupQueryKeys.all, 'status', libraryId, taskId],
  backupMutation: (libraryId: string) => [...libraryBackupQueryKeys.all, 'create-backup', libraryId],
};
