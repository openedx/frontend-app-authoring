import { Slot } from '@openedx/frontend-base';

import { CourseVideosTable } from '@src/files-and-videos/videos-page/CourseVideosTable';

export const videosPageTableSlotId = 'org.openedx.frontend.slot.authoring.videosPageTable.v1';

export interface VideosPageTableSlotProps {
  courseId: string;
}

const VideosPageTableSlot = ({ courseId }: VideosPageTableSlotProps) => (
  <Slot id={videosPageTableSlotId} courseId={courseId}>
    <CourseVideosTable />
  </Slot>
);

export default VideosPageTableSlot;
