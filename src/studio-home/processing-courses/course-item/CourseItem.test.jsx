import {
  fireEvent,
  initializeMocks,
  render,
  screen,
  waitFor,
} from '@src/testUtils';
import { getCourseNotificationUrl } from '../../data/api';
import { studioHomeQueryKeys } from '../../data/apiHooks';
import messages from './messages';
import CourseItem from '.';

let axiosMock;
let queryClient;

const course = {
  displayName: 'course-name-fake',
  courseKey: 'course-key-fake',
  org: 'course-org-fake',
  number: 'course-number-fake',
  run: 'course-run-fake',
  isInProgress: true,
  isFailed: true,
  dismissLink: 'course-dismiss-link-fake',
};

const props = { course };

describe('<CourseItem />', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
    queryClient = mocks.queryClient;
    axiosMock.onDelete(getCourseNotificationUrl(course.dismissLink)).reply(200);
  });

  it('renders successfully', () => {
    render(<CourseItem {...props} />);
    const subtitle = `${course.org} / ${course.number} / ${course.run}`;
    expect(screen.getAllByText(course.displayName)).toHaveLength(2);
    expect(screen.getAllByText(subtitle)).toHaveLength(2);
    expect(screen.getByText(messages.itemInProgressActionText.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.itemIsFailedActionText.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.itemFailedFooterText.defaultMessage)).toBeInTheDocument();
    expect(screen.getByText(messages.itemFailedFooterButton.defaultMessage)).toBeInTheDocument();
  });

  it('dismisses the notification of a failed rerun, then reloads the course list', async () => {
    const invalidateQueries = jest.spyOn(queryClient, 'invalidateQueries');
    render(<CourseItem {...props} />);

    fireEvent.click(screen.getByRole('button', { name: messages.itemFailedFooterButton.defaultMessage }));

    await waitFor(() => expect(axiosMock.history.delete.length).toEqual(1));
    expect(axiosMock.history.delete[0].url).toEqual(getCourseNotificationUrl(course.dismissLink));
    await waitFor(() => {
      expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: studioHomeQueryKeys.allCoursesV2() });
    });
  });
});
