import {
  Outlet,
  useLocation,
  useNavigationType,
} from 'react-router-dom';

import { CourseAuthoringProvider } from '@src/CourseAuthoringContext';
import { getCourseDetailsUrl } from '@src/data/api';
import { mockWaffleFlags } from '@src/data/apiHooks.mock';
import { pagesAndResourcesRoutes } from '@src/routes';
import {
  initializeMocks,
  renderRoutes,
  screen,
  userEvent,
  waitFor,
} from '@src/testUtils';
// The route loads the page lazily. Importing it here keeps that load out of the first test's time limit.
import './CustomPages';
import { getTabHandlerUrl } from './data/api';
import messages from './messages';

jest.mock('@src/editors/EditorPage', () => ({
  __esModule: true,
  default: ({ blockId, onCancel, onSave }: {
    blockId: string;
    onCancel: () => void;
    onSave: (result: unknown) => void;
  }) => (
    <div>
      <p>{`Editor for ${blockId}`}</p>
      <button type="button" onClick={() => onCancel()}>Cancel editing</button>
      <button type="button" onClick={() => onSave({ metadata: { display_name: 'Renamed page' } })}>Save page</button>
    </div>
  ),
}));

const courseId = 'course-v1:edX+DemoX+Demo_Course';
const pagesPath = `/course/${courseId}/custom-pages`;

const Location = () => {
  const { pathname } = useLocation();
  return <output aria-label="Current location">{`${useNavigationType()} ${pathname}`}</output>;
};

// The page and its editor, as in `src/routes.tsx`. The page's route is `custom-pages/*`, and the editor is at
// `custom-pages/editor`, in a descendant route of the page's.
const renderPagesRoute = (path: string) =>
  renderRoutes([
    {
      element: (
        <CourseAuthoringProvider courseId={courseId}>
          <Location />
          <Outlet />
        </CourseAuthoringProvider>
      ),
      children: [{ path: '/course/:courseId', children: pagesAndResourcesRoutes }],
    },
  ], path);

describe('the custom pages route', () => {
  beforeEach(() => {
    const { axiosMock } = initializeMocks();
    mockWaffleFlags();
    axiosMock.onGet(getCourseDetailsUrl(courseId, 'abc123')).reply(200, { name: 'Test Course' });
    axiosMock.onGet(getTabHandlerUrl(courseId)).reply(200, [{
      type: 'static_tab',
      name: 'Page 1',
      tab_id: 'static_tab_1',
      id: 'mOckID1',
      course_staff_only: false,
    }]);
  });

  it('opens the editor in the router, and goes back to the page when it is cancelled', async () => {
    const user = userEvent.setup();
    const { router } = renderPagesRoute(pagesPath);

    await user.click(await screen.findByRole('button', { name: messages.editTooltipContent.defaultMessage }));
    expect(await screen.findByText('Editor for mOckID1')).toBeVisible();
    expect(screen.getByLabelText('Current location').textContent).toBe(`PUSH ${pagesPath}/editor`);
    expect(screen.getAllByRole('main')).toHaveLength(1);

    await user.click(screen.getByRole('button', { name: 'Cancel editing' }));
    await waitFor(() => expect(screen.getByLabelText('Current location').textContent).toBe(`PUSH ${pagesPath}`));
    expect(screen.queryByText('Editor for mOckID1')).not.toBeInTheDocument();
    expect(screen.getByText('Page 1')).toBeVisible();
    expect(router.state.location.pathname).toBe(pagesPath);
  });

  it('goes back to the page in the router when the editor saves, with the new name', async () => {
    const user = userEvent.setup();
    renderPagesRoute(pagesPath);

    await user.click(await screen.findByRole('button', { name: messages.editTooltipContent.defaultMessage }));
    await user.click(await screen.findByRole('button', { name: 'Save page' }));

    await waitFor(() => expect(screen.getByLabelText('Current location').textContent).toBe(`PUSH ${pagesPath}`));
    expect(screen.queryByText('Editor for mOckID1')).not.toBeInTheDocument();
    expect(await screen.findByText('Renamed page')).toBeVisible();
  });

  it('shows the page alone when the editor address is loaded with no page picked', async () => {
    renderPagesRoute(`${pagesPath}/editor`);

    expect(await screen.findByText('Page 1')).toBeVisible();
    expect(screen.queryByText(/^Editor for/)).not.toBeInTheDocument();
    expect(screen.getByLabelText('Current location').textContent).toBe(`POP ${pagesPath}/editor`);
  });
});
