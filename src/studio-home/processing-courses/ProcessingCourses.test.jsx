import { initializeMocks, render, screen } from '@src/testUtils';

import messages from './messages';
import ProcessingCourses from '.';

const course = {
  displayName: 'course-name-fake',
  org: 'course-org-fake',
  number: 'course-number-fake',
  run: 'course-run-fake',
  isInProgress: true,
  isFailed: false,
  dismissLink: 'course-dismiss-link-fake',
};

describe('<ProcessingCourses />', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('renders successfully processing courses', () => {
    render(<ProcessingCourses courses={[{ ...course, courseKey: '1' }, { ...course, courseKey: '2' }]} />);
    expect(screen.getByText(messages.processingTitle.defaultMessage)).toBeInTheDocument();
    expect(screen.queryAllByTestId('course-item')).toHaveLength(2);
  });

  it('renders successfully empty list', () => {
    render(<ProcessingCourses courses={[]} />);
    expect(screen.getByText(messages.processingTitle.defaultMessage)).toBeInTheDocument();
    expect(screen.queryAllByTestId('course-item')).toHaveLength(0);
  });
});
