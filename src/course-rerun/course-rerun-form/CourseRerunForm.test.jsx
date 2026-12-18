import { initializeMocks, render, screen } from '@src/testUtils';
import studioHomeMock from '@src/studio-home/__mocks__/studioHomeMock';
import { getStudioHomeApiUrl } from '@src/studio-home/data/api';
import CourseRerunForm from '.';

const onClickCancelMock = jest.fn();

const props = {
  initialFormValues: {
    displayName: '',
    org: '',
    number: '',
    run: '',
  },
  onClickCancel: onClickCancelMock,
};

describe('<CourseRerunForm />', () => {
  beforeEach(() => {
    const { axiosMock } = initializeMocks();
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, studioHomeMock);
  });

  it('renders description successfully', () => {
    render(<CourseRerunForm {...props} />);
    expect(
      screen.getByText(
        'Provide identifying information for this re-run of the course. The original course is not affected in any way by a re-run',
        { exact: false },
      ),
    ).toBeInTheDocument();
  });
});
