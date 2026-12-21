import {
  LayoutOperationTypes,
  useSlotContext,
  useWidgets,
  WidgetOperationTypes,
} from '@openedx/frontend-base';

import {
  addSlotOperations,
  addTestApp,
  initializeMocks,
  render,
  screen,
} from '@src/testUtils';
import { textEditorWidgetId } from '@src/widgets/TextEditor';

import XBlockEditorSlot, { xblockEditorRole, xblockEditorSlotId } from '.';
import { addXBlockEditorApps } from './testUtils';

// The default content: the block's own editor, in an iframe.
jest.mock('@src/editors/AdvancedEditor', () => ({
  __esModule: true,
  default: ({ usageKey }: { usageKey: string; }) => <p>Advanced editor for {usageKey}</p>,
}));

const blockId = 'block-v1:Org+TS100+24+type@drag-and-drop-v2+block@1';
const props = {
  blockType: 'drag-and-drop-v2',
  blockId,
  learningContextId: 'course-v1:Org+TS100+24',
  onCancel: jest.fn(),
  onSave: jest.fn(),
  extraProps: { hint: 'value' },
};
const widgetId = 'org.example.widget.dragAndDropEditor';

const addEditor = (blockType = 'drag-and-drop-v2', id = widgetId, text = 'Drag and drop editor') => {
  const Editor = jest.fn<JSX.Element, [object]>(() => <p>{text}</p>);
  addTestApp({
    slots: [{
      slotId: xblockEditorSlotId,
      id,
      role: xblockEditorRole(blockType),
      op: WidgetOperationTypes.APPEND,
      component: Editor,
    }],
  });
  return Editor;
};

describe('XBlockEditorSlot', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('has its documented ID', () => {
    expect(xblockEditorSlotId).toBe('org.openedx.frontend.slot.authoring.xblockEditor.v1');
  });

  it('gives each block type its documented role', () => {
    expect(xblockEditorRole('drag-and-drop-v2')).toBe(
      'org.openedx.frontend.role.authoring.xblockEditor.drag-and-drop-v2',
    );
  });

  it('shows the block\'s own editor when no widget has the role for its type', () => {
    render(<XBlockEditorSlot {...props} />);

    expect(screen.getByText(`Advanced editor for ${blockId}`)).toBeInTheDocument();
  });

  it('shows nothing for a block yet to be created, when no widget has the role for its type', () => {
    const { container } = render(<XBlockEditorSlot {...props} blockId="" />);

    expect(container).toBeEmptyDOMElement();
  });

  it('shows the widget with the role for the block type, which receives its props', () => {
    const Editor = addEditor();

    render(<XBlockEditorSlot {...props} />);

    expect(screen.getByText('Drag and drop editor')).toBeInTheDocument();
    expect(screen.queryByText(/Advanced editor/)).not.toBeInTheDocument();
    expect(Editor.mock.calls[0][0]).toEqual(props);
  });

  it('shows only the editor for the block type', () => {
    addEditor('html');

    render(<XBlockEditorSlot {...props} />);

    expect(screen.queryByText('Drag and drop editor')).not.toBeInTheDocument();
    expect(screen.getByText(`Advanced editor for ${blockId}`)).toBeInTheDocument();
  });

  it('shows only the last of several widgets with the role for the block type', () => {
    addEditor('drag-and-drop-v2', 'org.example.widget.firstEditor', 'First editor');
    addEditor('drag-and-drop-v2', 'org.example.widget.secondEditor', 'Second editor');

    render(<XBlockEditorSlot {...props} />);

    expect(screen.queryByText('First editor')).not.toBeInTheDocument();
    expect(screen.getByText('Second editor')).toBeInTheDocument();
  });

  it('shows the block\'s own editor again once a site removes the widget', () => {
    addEditor();
    addSlotOperations([{ slotId: xblockEditorSlotId, op: WidgetOperationTypes.REMOVE, relatedId: widgetId }]);

    render(<XBlockEditorSlot {...props} />);

    expect(screen.queryByText('Drag and drop editor')).not.toBeInTheDocument();
    expect(screen.getByText(`Advanced editor for ${blockId}`)).toBeInTheDocument();
  });

  describe('with Authoring\'s editors', () => {
    const htmlProps = { ...props, blockType: 'html', blockId: 'block-v1:Org+TS100+24+type@html+block@1' };

    beforeEach(() => {
      addXBlockEditorApps();
    });

    it('shows a site\'s replacement of a built-in editor that has the same role', () => {
      addSlotOperations([{
        slotId: xblockEditorSlotId,
        id: 'org.example.widget.textEditor',
        role: xblockEditorRole('html'),
        op: WidgetOperationTypes.REPLACE,
        relatedId: textEditorWidgetId,
        element: <p>My text editor</p>,
      }]);

      render(<XBlockEditorSlot {...htmlProps} />);

      expect(screen.getByText('My text editor')).toBeInTheDocument();
    });

    it('shows the default content for a replacement of a built-in editor without the role', () => {
      addSlotOperations([{
        slotId: xblockEditorSlotId,
        id: 'org.example.widget.textEditor',
        op: WidgetOperationTypes.REPLACE,
        relatedId: textEditorWidgetId,
        element: <p>My text editor</p>,
      }]);

      render(<XBlockEditorSlot {...htmlProps} />);

      expect(screen.queryByText('My text editor')).not.toBeInTheDocument();
      expect(screen.getByText(`Advanced editor for ${htmlProps.blockId}`)).toBeInTheDocument();
    });

    it('shows a widget a site appends with the role of a built-in editor, in its place', () => {
      addEditor('html', 'org.example.widget.textEditor', 'My text editor');

      render(<XBlockEditorSlot {...htmlProps} />);

      expect(screen.getByText('My text editor')).toBeInTheDocument();
    });
  });

  it('lets a site replace its default content, under the same ID', () => {
    addSlotOperations([{
      slotId: xblockEditorSlotId,
      id: 'defaultContent',
      op: WidgetOperationTypes.REPLACE,
      relatedId: 'defaultContent',
      element: <p>No editor here</p>,
    }]);

    render(<XBlockEditorSlot {...props} />);

    expect(screen.getByText('No editor here')).toBeInTheDocument();
  });

  it('lets a site replace its layout', () => {
    addEditor();
    const Layout = () => {
      const { blockType } = useSlotContext() as unknown as typeof props;
      return <div>{useWidgets().length} widgets for {blockType}</div>;
    };
    addSlotOperations([{ slotId: xblockEditorSlotId, op: LayoutOperationTypes.REPLACE, component: Layout }]);

    render(<XBlockEditorSlot {...props} />);

    expect(screen.getByText('2 widgets for drag-and-drop-v2')).toBeInTheDocument();
  });
});
