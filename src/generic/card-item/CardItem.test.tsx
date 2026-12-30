import { getConfig } from '@edx/frontend-platform';

import {
  initializeMocks,
  render,
  screen,
  userEvent,
} from '@src/testUtils';
import messages from './messages';
import { CardItem } from '.';

const course = {
  courseKey: 'course-v1:HarvardX+123+2023',
  displayName: 'Managing Risk in the Information Age',
  lmsLink:
    '//localhost:18000/courses/course-v1:HarvardX+123+2023/jump_to/block-v1:HarvardX+123+2023+type@course+block@course',
  number: '123',
  org: 'HarvardX',
  rerunLink: '/course_rerun/course-v1:HarvardX+123+2023',
  run: '2023',
  url: '/course/course-v1:HarvardX+123+2023',
};

const readOnlyCourse = {
  courseKey: 'org.0/course_0/Run_0',
  displayName: 'Run 0',
  lmsLink: null,
  number: 'course_0',
  org: 'org.0',
  rerunLink: null,
  run: 'Run_0',
  url: '',
};

describe('<CardItem />', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('should render course details for non-library course', () => {
    render(<CardItem {...course} />);
    expect(screen.getByText(`${course.org} / ${course.number} / ${course.run}`)).toBeInTheDocument();
  });

  it('should render rerun and view live links when showRerunLink is true', async () => {
    const user = userEvent.setup();
    render(<CardItem {...course} showRerunLink />);
    const courseTitleLink = screen.getByText(course.displayName);
    expect(courseTitleLink).toHaveAttribute('href', course.url);
    await user.click(screen.getByRole('button', { name: /course actions/i }));
    const btnReRunCourse = await screen.findByRole('link', { name: messages.btnReRunText.defaultMessage });
    expect(btnReRunCourse).toHaveAttribute('href', course.rerunLink);
    const viewLiveLink = screen.getByRole('link', { name: messages.viewLiveBtnText.defaultMessage });
    expect(viewLiveLink).toHaveAttribute('href', course.lmsLink);
  });

  it('should hide rerun link by default', async () => {
    const user = userEvent.setup();
    render(<CardItem {...course} />);
    await user.click(screen.getByRole('button', { name: /course actions/i }));
    expect(await screen.findByRole('link', { name: messages.viewLiveBtnText.defaultMessage })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: messages.btnReRunText.defaultMessage })).not.toBeInTheDocument();
  });

  it('should render course details for library course', () => {
    const props = { ...course, isLibraries: true };
    render(<CardItem {...props} />);
    const courseTitleLink = screen.getByText(props.displayName);
    expect(courseTitleLink).toHaveAttribute('href', `${getConfig().STUDIO_BASE_URL}${props.url}`);
    expect(screen.getByText(`${props.org} / ${props.number}`)).toBeInTheDocument();
  });

  it('should be read only course if old mongo course', () => {
    render(<CardItem {...readOnlyCourse} />);
    expect(screen.queryByText(readOnlyCourse.displayName)).not.toHaveAttribute('href');
    expect(screen.queryByText(messages.btnReRunText.defaultMessage)).not.toBeInTheDocument();
    expect(screen.queryByText(messages.viewLiveBtnText.defaultMessage)).not.toBeInTheDocument();
  });

  it('should render export button for library card when exportUrl is provided', () => {
    const props = { ...course, isLibraries: true };
    const exportUrl = 'http://localhost:18010/export/library-v1:LSE+123';
    render(<CardItem {...props} exportUrl={exportUrl} />);
    const exportBtn = screen.getByRole('link', { name: messages.exportLibraryBtnText.defaultMessage });
    expect(exportBtn).toHaveAttribute('href', exportUrl);
  });

  it('should not render export button when exportUrl is not provided', () => {
    const props = { ...course, isLibraries: true };
    render(<CardItem {...props} />);
    expect(screen.queryByRole('link', { name: messages.exportLibraryBtnText.defaultMessage })).not.toBeInTheDocument();
  });

  it('should render course key if displayname is empty', () => {
    const courseKeyTest = 'course-key';
    render(
      <CardItem
        {...course}
        displayName=""
        courseKey={courseKeyTest}
        lmsLink="lmsLink"
        rerunLink="returnLink"
        url="url"
      />,
    );
    expect(screen.getByText(courseKeyTest)).toBeInTheDocument();
  });
});
