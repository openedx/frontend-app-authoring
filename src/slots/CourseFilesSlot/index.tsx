import { Slot } from '@openedx/frontend-base';

import { CourseFilesTable } from '@src/files-and-videos/files-page/CourseFilesTable';

export const courseFilesSlotId = 'org.openedx.frontend.slot.authoring.filesPageTable.v1';

export interface CourseFilesSlotProps {
  courseId: string;
}

const CourseFilesSlot = ({ courseId }: CourseFilesSlotProps) => (
  <Slot id={courseFilesSlotId} courseId={courseId}>
    <CourseFilesTable />
  </Slot>
);

export default CourseFilesSlot;
