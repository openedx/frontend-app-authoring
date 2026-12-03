import React from 'react';
import {
  FormattedMessage,
  useIntl,
} from '@edx/frontend-platform/i18n';
import { getExternalLinkUrl } from '@edx/frontend-platform';
import {
  Hyperlink,
  Form,
} from '@openedx/paragon';

import { useEditorContext } from '@src/editors/EditorContext';
import { useEditorBlock, useVideoFeatures } from '@src/editors/data/apiHooks';
import CollapsibleFormWidget from '@src/editors/sharedComponents/CollapsibleFormWidget/CollapsibleFormWidget';
import { useVideoEditor } from '@src/editors/containers/VideoEditor/VideoEditorContext';
import messages from './messages';
import * as hooks from './hooks';

const defaultVideoSharing = { level: 'block', value: false };

/**
 * Collapsible Form widget controlling video thumbnail
 */
const SocialShareWidget = () => {
  const intl = useIntl();
  const { isLibrary } = useEditorContext();
  const { state: { allowVideoSharing = defaultVideoSharing } } = useVideoEditor();
  const { data: block } = useEditorBlock();
  const { data: videoFeatures } = useVideoFeatures();
  const isSetByCourse = allowVideoSharing.level === 'course';
  const videoSharingEnabled = isLibrary ? !!videoFeatures?.videoSharingEnabled : !!block?.video_sharing_enabled;
  const learnMoreLink = block?.video_sharing_doc_url ||
    getExternalLinkUrl('https://docs.openedx.org/en/latest/educators/how-tos/course_development/social_sharing.html');
  const onSocialSharingCheckboxChange = hooks.useTrackSocialSharingChange();

  const getSubtitle = () => {
    if (allowVideoSharing.value) {
      return intl.formatMessage(messages.enabledSubtitle);
    }
    return intl.formatMessage(messages.disabledSubtitle);
  };

  return (videoSharingEnabled ?
    (
      <CollapsibleFormWidget
        fontSize="x-small"
        title={intl.formatMessage(messages.title)}
        subtitle={getSubtitle()}
      >
        <div>
          <FormattedMessage {...messages.socialSharingDescription} />
        </div>
        <Form.Checkbox
          className="mt-3"
          checked={allowVideoSharing.value}
          disabled={isSetByCourse}
          onChange={onSocialSharingCheckboxChange}
        >
          <div className="small text-gray-700">
            {intl.formatMessage(messages.socialSharingCheckboxLabel)}
          </div>
        </Form.Checkbox>
        {isSetByCourse && (
          <>
            <div className="mt-2">
              <FormattedMessage {...messages.overrideSocialSharingNote} />
            </div>
            <div>
              <FormattedMessage {...messages.disclaimerSettingLocation} />
            </div>
          </>
        )}
        <div className="mt-3">
          <Hyperlink className="text-primary-500" destination={learnMoreLink} target="_blank">
            {intl.formatMessage(messages.learnMoreLinkLabel)}
          </Hyperlink>
        </div>
      </CollapsibleFormWidget>
    ) :
    null);
};

export default SocialShareWidget;
