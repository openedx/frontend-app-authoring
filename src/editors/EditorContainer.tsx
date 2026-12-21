import React from 'react';
import { useHref, useParams, useSearchParams } from 'react-router-dom';
import { useIntl } from '@openedx/frontend-base';
import { Button, Hyperlink } from '@openedx/paragon';
import { Warning as WarningIcon } from '@openedx/paragon/icons';

import EditorPage from './EditorPage';
import AlertMessage from '../generic/alert-message';
import messages from './messages';
import { getLibraryId } from '../generic/key-utils';
import { getAuthoringPath } from '../paths';

interface Props {
  /** Course ID or Library ID */
  learningContextId: string;
}

/**
 * The block editor on a page of its own. It passes the editor no callbacks, so closing the editor goes back to where
 * it was opened from (see `EditorPage`).
 */
const EditorContainer: React.FC<Props> = ({
  learningContextId,
}) => {
  const intl = useIntl();
  const { blockType, blockId } = useParams();
  const [searchParams] = useSearchParams();
  const upstreamLibRef = searchParams.get('upstreamLibRef');
  // The library's page, opened in a new tab. A plain anchor's href needs the router's basename, hence `useHref()`.
  const libraryBlockHref = useHref(
    upstreamLibRef
      ? getAuthoringPath(`/library/${getLibraryId(upstreamLibRef)}/components?usageKey=${upstreamLibRef}`)
      : '.',
  );

  if (blockType === undefined || blockId === undefined) {
    // istanbul ignore next - This shouldn't be possible; it's just here to satisfy the type checker.
    return <div>Error: missing URL parameters</div>;
  }

  const getLibraryBlockUrl = () => {
    if (!upstreamLibRef) {
      // istanbul ignore next
      return '';
    }
    return libraryBlockHref;
  };

  return (
    <div className="editor-page">
      <AlertMessage
        className="m-3"
        show={!!upstreamLibRef}
        variant="warning"
        icon={WarningIcon}
        title={intl.formatMessage(messages.libraryBlockEditWarningTitle)}
        description={intl.formatMessage(messages.libraryBlockEditWarningDescription)}
        actions={[
          <Button
            key="edit-warning"
            destination={getLibraryBlockUrl()}
            target="_blank"
            rel="noopener noreferrer"
            showLaunchIcon
            as={Hyperlink}
          >
            {intl.formatMessage(messages.libraryBlockEditWarningLink)}
          </Button>,
        ]}
      />
      <EditorPage
        courseId={learningContextId}
        blockType={blockType}
        blockId={blockId}
      />
    </div>
  );
};

export default EditorContainer;
