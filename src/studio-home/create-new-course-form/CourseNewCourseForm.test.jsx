import { initializeMocks, render, screen } from '@src/testUtils';
import studioHomeMock from '@src/studio-home/__mocks__/studioHomeMock';
import { getStudioHomeApiUrl } from '../data/api';
import messages from './messages';
import CourseNewCourseForm from '.';

const onClickCancelMock = jest.fn();

const props = {
  handleOnClickCancel: onClickCancelMock,
};

describe('<CourseNewCourseForm />', () => {
  beforeEach(() => {
    const { axiosMock } = initializeMocks();
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, studioHomeMock);
  });

  it('renders form successfully', () => {
    render(<CourseNewCourseForm {...props} />);
    expect(screen.getByText(messages.createNewCourse.defaultMessage)).toBeInTheDocument();
  });
});
