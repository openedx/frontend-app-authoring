import { sendTrackEvent } from '@edx/frontend-platform/analytics';
import { useEditorContext } from '@src/editors/EditorContext';
import { useVideoEditor } from '@src/editors/containers/VideoEditor/VideoEditorContext';
import { analyticsEvents } from './constants';

export const useTrackSocialSharingChange = () => {
  const { blockId, blockType, learningContextId } = useEditorContext();
  const { getState, updateField } = useVideoEditor();
  return (event) => {
    sendTrackEvent(
      analyticsEvents.socialSharingSettingChanged,
      {
        blockId,
        blockType,
        learningContextId,
        value: event.target.checked,
      },
    );
    updateField({
      allowVideoSharing: {
        ...getState().allowVideoSharing,
        value: event.target.checked,
      },
    });
  };
};

export default useTrackSocialSharingChange;
