import {
  initializeMocks,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@src/testUtils';
import studioHomeMock from '@src/studio-home/__mocks__/studioHomeMock';
import { getCourseRerunUrl, getOrganizationsUrl } from '@src/generic/data/api';
import createOrRerunMessages from '@src/generic/create-or-rerun-course/messages';
import { getStudioHomeApiUrl } from '../studio-home/data/api';
import messages from './messages';
import { getSiteConfig } from '@openedx/frontend-base';
import CourseRerun from '.';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'), // use actual for all non-hook parts
  useNavigate: () => mockNavigate,
}));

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
    path: '/course/:courseId/course_rerun',
    params: { courseId },
  });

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

  it('should navigate to /home on cancel button click', async () => {
    renderComponent();
    const cancelButton = (await screen.findAllByRole('button', { name: messages.cancelButton.defaultMessage }))[0];

    fireEvent.click(cancelButton);
    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith('/home');
    });
  });

  it('shows the spinner before the organizations are loaded', async () => {
    axiosMock.onGet(getOrganizationsUrl()).reply(() => new Promise(() => {}));

    renderComponent();
    const spinner = await screen.findByRole('status');
    expect(spinner.textContent).toEqual('Loading...');
  });

  it('should show footer', async () => {
    renderComponent();
    await screen.findByText('Looking for help with Studio?');
    const lmsElement = await screen.findByText('LMS');
    expect(lmsElement).toHaveAttribute('href', getSiteConfig().lmsBaseUrl);
  });
});
