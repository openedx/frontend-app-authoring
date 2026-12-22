import { useParams } from 'react-router-dom';

import EditorContainer from '@src/editors/EditorContainer';

/** A block editor on a page of its own: `course/:courseId/editor/:blockType/:blockId?`. */
const CourseEditorPage = () => {
  const { courseId } = useParams();

  if (courseId === undefined) {
    // istanbul ignore next - This shouldn't be possible; it's just here to satisfy the type checker.
    throw new Error('Error: route is missing courseId.');
  }

  return <EditorContainer learningContextId={courseId} />;
};

export default CourseEditorPage;
