import { useParams } from 'react-router-dom';
import { useCourseAuthoringContext } from '@src/CourseAuthoringContext';
import VideoSelectorPage from '@src/editors/VideoSelectorPage';

const VideoSelectorContainer = () => {
  const { blockId } = useParams();
  const { courseId } = useCourseAuthoringContext();

  if (blockId === undefined) {
    // istanbul ignore next - The route always has a block id; this is here to satisfy the type checker.
    return <div>Error: missing URL parameters</div>;
  }

  return (
    <div className="selector-page">
      <VideoSelectorPage
        blockId={blockId}
        courseId={courseId}
      />
    </div>
  );
};

export default VideoSelectorContainer;
