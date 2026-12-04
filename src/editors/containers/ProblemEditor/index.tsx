import React from 'react';
import { Spinner } from '@openedx/paragon';
import { FormattedMessage, useIntl } from '@edx/frontend-platform/i18n';

import { useEditorContext } from '@src/editors/EditorContext';
import { useBlockAncestors, useEditorBlock, useProblemDefaultSettings } from '@src/editors/data/apiHooks';
import { EditorComponent } from '@src/editors/EditorComponent';

import SelectTypeModal from './components/SelectTypeModal';
import EditProblemView from './components/EditProblemView';
import { buildInitialProblemState } from './data/loadProblem';
import { ProblemStateProvider, useProblemState } from './ProblemStateContext';
import messages from './messages';

export interface Props extends EditorComponent {}

const noDefaultSettings = {};

/** Shows the type selection until the problem has a type, then the editor. */
const ProblemEditorBody: React.FC<Props> = ({ onClose, returnFunction = null, extraProps = null }) => {
  const { state: { problemType } } = useProblemState();
  if (problemType === null) {
    return <SelectTypeModal onClose={onClose} openAdvanced={extraProps?.problemType === 'advanced'} />;
  }
  return <EditProblemView returnFunction={returnFunction} />;
};

/** Seeds the problem state once the block and the course defaults have loaded. */
const LoadedProblemEditor: React.FC<Props & { defaultSettings: Record<string, any>; }> = ({
  defaultSettings,
  ...props
}) => {
  const intl = useIntl();
  const { data: blockData } = useEditorBlock();
  const { setEditedTitle } = useEditorContext();
  const [{ state: initialState, title }] = React.useState(() =>
    buildInitialProblemState({
      blockData,
      defaultSettings,
      selectedProblemType: props.extraProps?.problemType,
      formatMessage: intl.formatMessage,
    })
  );

  React.useEffect(() => {
    if (title !== null) {
      setEditedTitle(title);
    }
  }, []);

  return (
    <ProblemStateProvider initialState={initialState}>
      <ProblemEditorBody {...props} />
    </ProblemStateProvider>
  );
};

/**
 * Renders the form with all field to edit a problem
 *
 * When create a new problem, seet extraProps.problemType to skip the select step
 * and go directly to the edit page using the given problem type.
 */
const ProblemEditor: React.FC<Props> = (props) => {
  const { shouldCreateBlock } = useEditorContext();
  const block = useEditorBlock();
  const defaultSettings = useProblemDefaultSettings();
  // Not read here: started now so that it loads alongside the block, rather than only once `EditorContainer`
  // mounts with the loaded editor.
  useBlockAncestors();

  // Once the editor has loaded, it stays loaded. A query that failed goes back to loading if it is fetched again, and
  // that must not take the form (and the user's edits) away.
  const [loadedDefaults, setLoadedDefaults] = React.useState<Record<string, any> | null>(null);
  if (loadedDefaults !== null) {
    return <LoadedProblemEditor {...props} defaultSettings={loadedDefaults} />;
  }

  const blockFinished = shouldCreateBlock || block.isSuccess || block.isError;
  const defaultSettingsFinished = defaultSettings.isSuccess || defaultSettings.isError;

  if (!blockFinished || (!block.isError && !defaultSettingsFinished)) {
    return (
      <div className="text-center p-6">
        <Spinner
          animation="border"
          className="m-3"
          screenReaderText="Loading Problem Editor"
        />
      </div>
    );
  }

  if (block.isError) {
    return (
      <div className="text-center p-6">
        <FormattedMessage {...messages.blockFailed} />
      </div>
    );
  }

  // If the course defaults could not be loaded, carry on without them, as before.
  const defaults = defaultSettings.data ?? noDefaultSettings;
  setLoadedDefaults(defaults);
  return <LoadedProblemEditor {...props} defaultSettings={defaults} />;
};

export default ProblemEditor;
