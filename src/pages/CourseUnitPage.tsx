import CourseUnit from '@src/course-unit/CourseUnit';
import { IframeProvider } from '@src/generic/hooks/context/iFrameContext';

const CourseUnitPage = () => (
  <IframeProvider>
    <CourseUnit />
  </IframeProvider>
);

export default CourseUnitPage;
