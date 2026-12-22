import { Slot } from '@openedx/frontend-base';

import { CourseFilesTable } from '@src/files-and-videos/files-page/CourseFilesTable';

export const filesPageTableSlotId = 'org.openedx.frontend.slot.authoring.filesPageTable.v1';

export interface FilesPageTableSlotProps {
  courseId: string;
}

const FilesPageTableSlot = ({ courseId }: FilesPageTableSlotProps) => (
  <Slot id={filesPageTableSlotId} courseId={courseId}>
    <CourseFilesTable />
  </Slot>
);

export default FilesPageTableSlot;
