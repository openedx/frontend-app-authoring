import { snakeCaseObject } from '@openedx/frontend-base';
import {
  render,
  screen,
  initializeMocks,
  fireEvent,
  waitFor,
} from '../testUtils';
import editorCmsApi from './data/services/cms/api';

import EditorPage from './EditorPage';
import { addXBlockEditorApps } from '@src/slots/XBlockEditorSlot/testUtils';
// The editor the text editor app loads lazily, loaded up front.
import '@src/widgets/TextEditor/editor';

// Always mock out the "fetch course images" endpoint:
jest.spyOn(editorCmsApi, 'fetchCourseImages').mockImplementation(async () => ( // eslint-disable-next-line
  { data: { assets: [], start: 0, end: 0, page: 0, pageSize: 50, totalCount: 0 } }
));
// Mock out the 'get ancestors' API:
jest.spyOn(editorCmsApi, 'fetchByUnitId').mockImplementation(async () => ({
  status: 200,
  data: {
    ancestors: [{
      id: 'block-v1:Org+TS100+24+type@vertical+block@parent',
      display_name: 'You-Knit? The Test Unit',
      category: 'vertical',
      has_children: true,
    }],
  },
}));
jest.mock('../library-authoring/LibraryBlock', () => ({
  LibraryBlock: jest.fn(() => <div>Advanced Editor Iframe</div>),
}));
// Nothing has been edited, so closing the editor does not ask first.
jest.mock('@src/widgets/TextEditor/editor/hooks', () => ({
  ...jest.requireActual('@src/widgets/TextEditor/editor/hooks'),
  isDirty: () => () => false,
}));
const mockNavigate = jest.fn();
jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useNavigate: () => mockNavigate,
}));

const defaultPropsHtml = {
  blockId: 'block-v1:Org+TS100+24+type@html+block@123456html',
  blockType: 'html',
  courseId: 'course-v1:Org+TS100+24',
  onCancel: jest.fn(),
  onSave: jest.fn(),
};
const fieldsHtml = {
  displayName: 'Introduction to Testing',
  data: '<p>This is a text component which uses <strong>HTML</strong>.</p>',
  metadata: { displayName: 'Introduction to Testing' },
};

describe('EditorPage', () => {
  beforeEach(() => {
    initializeMocks();
    addXBlockEditorApps();
  });

  test('it can display the Text (html) editor in a modal', async () => {
    jest.spyOn(editorCmsApi, 'fetchBlockById').mockImplementation(async () => (
      { status: 200, data: snakeCaseObject(fieldsHtml) }
    ));

    render(<EditorPage {...defaultPropsHtml} />);

    // Then the editor should open
    expect(await screen.findByRole('heading', { name: /Introduction to Testing/ })).toBeInTheDocument();

    const modalElement = screen.getByRole('dialog');
    expect(modalElement.classList).toContain('pgn__modal');
    expect(modalElement.classList).toContain('pgn__modal-xl');
    expect(modalElement.classList).not.toContain('pgn__modal-fullscreen');
  });

  test('it shows the Advanced Editor if there is no corresponding editor', async () => {
    jest.spyOn(editorCmsApi, 'fetchBlockById').mockImplementation(async () => ( // eslint-disable-next-line
      { status: 200, data: { display_name: 'Fake Un-editable Block', category: 'fake', metadata: {}, data: '' } }
    ));

    const defaultPropsFake = {
      ...defaultPropsHtml,
      blockId: 'block-v1:Org+TS100+24+type@fake+block@123456fake',
      blockType: 'fake',
    };
    render(<EditorPage {...defaultPropsFake} />);

    expect(await screen.findByText('Advanced Editor Iframe')).toBeInTheDocument();
  });

  describe('closing the editor', () => {
    const { onCancel, onSave, ...withoutCallbacks } = defaultPropsHtml;
    const exitEditor = async () => {
      expect(await screen.findByRole('heading', { name: /Introduction to Testing/ })).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: 'Exit the editor' }));
    };

    beforeEach(() => {
      jest.spyOn(editorCmsApi, 'fetchBlockById').mockImplementation(async () => (
        { status: 200, data: snakeCaseObject(fieldsHtml) }
      ));
      mockNavigate.mockClear();
      onCancel.mockClear();
    });

    test('it calls the onCancel it is given', async () => {
      render(<EditorPage {...defaultPropsHtml} />);
      await exitEditor();
      expect(onCancel).toHaveBeenCalledTimes(1);
      expect(onSave).not.toHaveBeenCalled();
      expect(mockNavigate).not.toHaveBeenCalled();
    });

    // The standalone editor route gives no callbacks.
    test('it goes back to the unit page through the router when given no onCancel', async () => {
      render(<EditorPage {...withoutCallbacks} />);
      // The way back is known once the block's unit has loaded.
      await waitFor(() => expect(editorCmsApi.fetchByUnitId).toHaveBeenCalled());
      await exitEditor();
      expect(mockNavigate).toHaveBeenCalledWith(
        '/course/course-v1:Org+TS100+24/container/block-v1:Org+TS100+24+type@vertical+block@parent'
          + '#block-v1:Org+TS100+24+type@html+block@123456html',
      );
    });

    // A v1 library is a legacy Studio page.
    test('it loads a v1 library in full when given no onCancel', async () => {
      const assign = jest.fn();
      const locationTemp = window.location;
      const { href, origin, protocol, host, hostname, port, pathname, search, hash } = locationTemp;
      const location = { href, origin, protocol, host, hostname, port, pathname, search, hash, assign };
      Object.defineProperty(window, 'location', { configurable: true, value: location });
      try {
        render(<EditorPage {...withoutCallbacks} courseId="library-v1:Org+Lib" />);
        await exitEditor();
        expect(assign).toHaveBeenCalledWith(expect.stringMatching(/\/library\/library-v1:Org\+Lib$/));
        expect(mockNavigate).not.toHaveBeenCalled();
      } finally {
        Object.defineProperty(window, 'location', { configurable: true, value: locationTemp });
      }
    });
  });
});
