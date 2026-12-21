import { getSiteConfig } from '@openedx/frontend-base';
import { Helmet } from 'react-helmet';

import {
  initializeMocks,
  fireEvent,
  render,
  renderRoutes,
  screen,
  waitFor,
} from '@src/testUtils';
import studioHomeMock from '@src/studio-home/__mocks__/studioHomeMock';
import { getCourseRerunUrl, getOrganizationsUrl } from '@src/generic/data/api';
import createOrRerunMessages from '@src/generic/create-or-rerun-course/messages';
import { getStudioHomeApiUrl } from '@src/studio-home/data/api';
import messages from './messages';
import CourseRerun from '.';

const courseId = 'course-v1:edX+DemoX+Demo_Course';
const courseRerunData = {
  allow_unicode_course_id: false,
  course_creator_status: 'granted',
  display_name: 'Demonstration Course',
  number: 'DemoX',
  org: 'edX',
  run: 'Demo_Course',
};

let axiosMock;

const renderComponent = () =>
  render(<CourseRerun />, {
    path: '/course_rerun/:courseId',
    params: { courseId },
  });

/** The rerun page and the home page it goes back to, as routes, so leaving it goes through the router. */
const renderWithHome = () =>
  renderRoutes([
    { path: '/course_rerun/:courseId', element: <CourseRerun /> },
    { path: '/home', element: <div>Studio home</div> },
  ], `/course_rerun/${courseId}`);

describe('<CourseRerun />', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, studioHomeMock);
    axiosMock.onGet(getOrganizationsUrl()).reply(200, ['edX', 'org']);
    axiosMock.onGet(getCourseRerunUrl(courseId)).reply(200, courseRerunData);
  });

  it('should render successfully, with the original course data', async () => {
    renderComponent();
    expect(await screen.findByText(`${messages.rerunTitle.defaultMessage} Demonstration Course`)).toBeInTheDocument();
    expect(screen.getByText('edX DemoX Demo_Course')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: messages.cancelButton.defaultMessage }).length).toBe(2);
    // The form starts with the original course values, except for the run
    expect(screen.getByPlaceholderText(createOrRerunMessages.courseDisplayNamePlaceholder.defaultMessage))
      .toHaveValue('Demonstration Course');
    expect(screen.getByPlaceholderText(createOrRerunMessages.courseNumberPlaceholder.defaultMessage))
      .toHaveValue('DemoX');
    expect(screen.getByPlaceholderText(createOrRerunMessages.courseRunPlaceholder.defaultMessage))
      .toHaveValue('');
  });

  it('is one main landmark, titled with the course name', async () => {
    renderComponent();
    await screen.findByText(`${messages.rerunTitle.defaultMessage} Demonstration Course`);
    expect(screen.getAllByRole('main')).toHaveLength(1);
    await waitFor(() =>
      expect(Helmet.peek().title).toEqual(`Create a re-run | Demonstration Course | ${getSiteConfig().siteName}`)
    );
  });

  it.each([
    ['header', 0],
    ['form', 1],
  ])('goes back to Studio home through the router on the %s cancel button', async (_where, index) => {
    const { router } = renderWithHome();
    const cancelButton = (await screen.findAllByRole('button', { name: messages.cancelButton.defaultMessage }))[index];

    fireEvent.click(cancelButton);
    expect(await screen.findByText('Studio home')).toBeInTheDocument();
    expect(router.state.location.pathname).toEqual('/home');
  });

  it('shows the spinner before the organizations are loaded', async () => {
    axiosMock.onGet(getOrganizationsUrl()).reply(() => new Promise(() => {}));

    renderComponent();
    const spinner = await screen.findByRole('status');
    expect(spinner.textContent).toEqual('Loading...');
    expect(screen.getAllByRole('main')).toHaveLength(1);
  });
});
