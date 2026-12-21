import {
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { IntlProvider } from '@openedx/frontend-base';

import { getAuthoringPath } from '@src/paths';
import { courseDetailsMock } from '@src/schedule-and-details/__mocks__';
import messages from './messages';
import EntranceExam from '.';

const onChangeMock = jest.fn();
const courseIdMock = 'course-id-bar';

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'),
  useParams: () => ({
    courseId: courseIdMock,
  }),
}));

const RootWrapper = (props) => (
  <IntlProvider locale="en">
    <MemoryRouter>
      <EntranceExam {...props} />
    </MemoryRouter>
  </IntlProvider>
);

const props = {
  errorEffort: '',
  isCheckedString: courseDetailsMock.entranceExamEnabled,
  entranceExamMinimumScorePct: courseDetailsMock.entranceExamMinimumScorePct,
  onChange: onChangeMock,
};

describe('<EntranceExam />', () => {
  it('renders successfully', () => {
    const { getByText, getAllByRole } = render(<RootWrapper {...props} />);
    const checkboxList = getAllByRole('checkbox');
    expect(getByText(messages.requirementsEntrance.defaultMessage)).toBeInTheDocument();
    expect(checkboxList.length).toBe(1);
    expect(checkboxList[0].checked).toBeTruthy();
  });

  it('links to the course outline of this app', () => {
    render(<RootWrapper {...props} />);
    const link = screen.getByRole('link', { name: messages.requirementsEntranceCollapseHyperlink.defaultMessage });
    expect(link).toHaveAttribute('href', getAuthoringPath(`/course/${courseIdMock}`));
    expect(link).toHaveAttribute('target', '_blank');
  });

  it('should toggle grade requirements after checkbox click', async () => {
    onChangeMock.mockClear();
    const ui = render(<RootWrapper {...props} />);
    const user = userEvent.setup();
    const checkbox = screen.getByRole('checkbox', {
      name: 'Require students to pass an exam before beginning the course.',
    });

    expect(checkbox).toBeChecked();
    expect(screen.queryByText('Grade requirements')).toBeInTheDocument();

    await user.click(checkbox);
    expect(onChangeMock).toHaveBeenCalledWith('false', 'entranceExamEnabled');
    ui.rerender(<RootWrapper {...props} isCheckedString="false" />);
    await waitFor(() => {
      expect(checkbox).not.toBeChecked();
      expect(screen.queryByText('Grade requirements')).not.toBeInTheDocument();
    });
  });

  it('disables checkbox when isEditable is false', () => {
    render(<RootWrapper {...props} isEditable={false} />);
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).toBeDisabled();
  });

  it('enables checkbox when isEditable is true', () => {
    render(<RootWrapper {...props} isEditable />);
    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).not.toBeDisabled();
  });
});
