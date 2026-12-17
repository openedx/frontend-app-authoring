import CourseUnit from '../course-unit/CourseUnit';
import { IframeProvider } from '../generic/hooks/context/iFrameContext';

const CourseUnitPage = () => (
  <IframeProvider>
    <CourseUnit />
  </IframeProvider>
);

export default CourseUnitPage;
