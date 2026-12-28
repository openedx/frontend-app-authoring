import React, { useState } from 'react';
import type { EditorView } from '@codemirror/view';
import { useIntl } from '@edx/frontend-platform/i18n';
import { Button, ButtonToolbar, useArrowKeyNavigation } from '@openedx/paragon';
import templates from '@src/editors/data/constants/basicProblemTemplates';
import { useProblemState } from '../../ProblemStateContext';
import messages from './messages';

// The legacy editor treats a leading "x " on a line as the correct-answer marker.
function formatChoices(text: string, checkbox: boolean) {
  return text.split(/\n+/).map(line => {
    const correct = /^\s*x\s+(?=\S)/i;
    const marker = correct.test(line) ? 'x' : ' ';
    const prefix = checkbox ? `[${marker}]` : `(${marker})`;
    return `${prefix} ${line.replace(correct, '')}`;
  }).join('\n');
}

function MarkdownToolbar({ editorRef }: { editorRef: React.RefObject<EditorView>; }) {
  const { formatMessage } = useIntl();
  const { setDirty } = useProblemState();
  const toolbar = useArrowKeyNavigation();
  const [active, setActive] = useState(0);

  const actions = [
    { label: messages.heading, format: (text: string) => `${text || formatMessage(messages.heading)}\n====` },
    {
      label: messages.multipleChoice,
      format: (text: string) => text ? formatChoices(text, false) : templates.singleSelect.markdown,
    },
    {
      label: messages.checkboxes,
      format: (text: string) => text ? formatChoices(text, true) : templates.multiSelect.markdown,
    },
    // Force a text response even when the selected answer looks like a number.
    { label: messages.textInput, format: (text: string) => text ? `s= ${text}` : templates.textInput.markdown },
    { label: messages.numericalInput, format: (text: string) => text ? `= ${text}` : templates.numeric.markdown },
    { label: messages.dropdown, format: (text: string) => text ? `[[${text}]]` : templates.dropdown.markdown },
    {
      label: messages.explanation,
      format: (text: string) => `[explanation]\n${text || formatMessage(messages.sampleExplanation)}\n[explanation]`,
    },
  ];

  const apply = (format: (text: string) => string) => {
    const view = editorRef.current;
    if (!view) { return; }
    const { doc, selection } = view.state;
    const { from, to } = selection.main;
    const text = doc.sliceString(from, to);
    // Problem markup uses whole lines. Keep surrounding prose outside the new block.
    const before = from > doc.lineAt(from).from ? '\n' : '';
    const after = to < doc.lineAt(to).to || text.endsWith('\n') ? '\n' : '';
    const insert = before + format(text.replace(/\n+$/, '')).replace(/\n$/, '') + after;
    view.dispatch({
      changes: { from, to, insert },
      selection: { anchor: from + insert.length },
      scrollIntoView: true,
    });
    setDirty(true);
    view.focus();
  };

  return (
    <ButtonToolbar
      ref={toolbar as React.RefObject<HTMLDivElement>}
      aria-label={formatMessage(messages.formatting)}
      className="mb-2"
    >
      {actions.map(({ label, format }, index) => (
        <Button
          key={label.id}
          type="button"
          size="sm"
          variant="light"
          tabIndex={active === index ? 0 : -1}
          onFocus={() => setActive(index)}
          onClick={() => apply(format)}
        >
          {formatMessage(label)}
        </Button>
      ))}
    </ButtonToolbar>
  );
}

export default MarkdownToolbar;
