import { useIntl } from '@openedx/frontend-base';
import { ModalDialog, Spinner } from '@openedx/paragon';

// Only the messages. The rest of `containers/EditorContainer` is the editors' code, which loads with each editor.
import editorContainerMessages from './containers/EditorContainer/messages';
import titleHeaderMessages from './containers/EditorContainer/components/TitleHeader/messages';

interface Props {
  /** Whether the editor is a modal of its own. If so, the modal shows at once, with the spinner in it. */
  modal: boolean;
  /** Called when the author closes the modal before the editor shows. */
  onCancel: () => void;
}

/** What shows while an editor's code loads: the editor's modal with a spinner, or only the spinner. */
const EditorLoading = ({ modal, onCancel }: Props) => {
  const intl = useIntl();
  const loading = intl.formatMessage(titleHeaderMessages.loading);
  const spinner = (
    <div className="d-flex justify-content-center p-5">
      <Spinner animation="border" screenReaderText={loading} />
    </div>
  );
  if (!modal) {
    return spinner;
  }
  return (
    <ModalDialog
      isOpen
      onClose={onCancel}
      title={intl.formatMessage(editorContainerMessages.modalTitle)}
      className="editor-modal"
      size="xl"
      isOverflowVisible={false}
      hasCloseButton={false}
    >
      <ModalDialog.Body>{spinner}</ModalDialog.Body>
    </ModalDialog>
  );
};

export default EditorLoading;
