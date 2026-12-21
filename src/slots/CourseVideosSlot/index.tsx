import { Slot } from '@openedx/frontend-base';

import { CourseVideosTable } from '@src/files-and-videos/videos-page/CourseVideosTable';

export const courseVideosSlotId = 'org.openedx.frontend.slot.authoring.videosPageTable.v1';

export interface CourseVideosSlotProps {
  courseId: string;
}

const CourseVideosSlot = ({ courseId }: CourseVideosSlotProps) => (
  <Slot id={courseVideosSlotId} courseId={courseId}>
    <CourseVideosTable />
  </Slot>
);

export default CourseVideosSlot;
