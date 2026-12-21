import React from 'react';
import {
  render,
  fireEvent,
  act,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { IntlProvider } from '@openedx/frontend-base';

import { courseDetailsMock, courseSettingsMock } from '@src/schedule-and-details/__mocks__';
import messages from './messages';
import entranceExamMessages from './entrance-exam/messages';
import RequirementsSection from '.';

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
      <RequirementsSection {...props} />
    </MemoryRouter>
  </IntlProvider>
);
const {
  effort,
  entranceExamEnabled,
  preRequisiteCourses,
  entranceExamMinimumScorePct,
} = courseDetailsMock;

const {
  aboutPageEditable,
  isEntranceExamsEnabled,
  possiblePreRequisiteCourses,
  isPrerequisiteCoursesEnabled,
} = courseSettingsMock;

const props = {
  effort,
  errorFields: {},
  aboutPageEditable,
  preRequisiteCourses,
  entranceExamEnabled,
  isEntranceExamsEnabled,
  possiblePreRequisiteCourses,
  entranceExamMinimumScorePct,
  isPrerequisiteCoursesEnabled,
  onChange: onChangeMock,
};

describe('<RequirementsSection />', () => {
  it('renders successfully', () => {
    const {
      getByText,
      getByLabelText,
      getByDisplayValue,
      getAllByRole,
    } = render(<RootWrapper {...props} />);
    const checkboxList = getAllByRole('checkbox');
    expect(getByText(messages.requirementsTitle.defaultMessage)).toBeInTheDocument();
    expect(getByText(messages.requirementsDescription.defaultMessage)).toBeInTheDocument();
    expect(getByLabelText(messages.timepickerLabel.defaultMessage)).toBeInTheDocument();
    expect(getByDisplayValue(props.effort)).toBeInTheDocument();
    expect(getByText(messages.timepickerHelpText.defaultMessage)).toBeInTheDocument();
    expect(getByLabelText(messages.dropdownLabel.defaultMessage)).toBeInTheDocument();
    expect(getByText(messages.dropdownHelpText.defaultMessage)).toBeInTheDocument();
    expect(getByText(entranceExamMessages.requirementsEntrance.defaultMessage)).toBeInTheDocument();
    expect(checkboxList.length).toBe(1);
    expect(checkboxList[0].checked).toBeTruthy();
  });

  it('should call onChange on input change', () => {
    const { getByDisplayValue } = render(<RootWrapper {...props} />);
    const input = getByDisplayValue(props.effort);
    act(() => {
      fireEvent.change(input, { target: { value: '12h' } });
    });
    expect(props.onChange).toHaveBeenCalledWith('12h', 'effort');
  });

  it('should hide content depend on flags', () => {
    const initialProps = {
      ...props,
      aboutPageEditable: false,
      isEntranceExamsEnabled: false,
      isPrerequisiteCoursesEnabled: false,
    };
    const { queryAllByLabelText } = render(<RootWrapper {...initialProps} />);
    expect(queryAllByLabelText(messages.timepickerLabel.defaultMessage).length).toBe(0);
    expect(queryAllByLabelText(messages.dropdownLabel.defaultMessage).length).toBe(0);
    expect(queryAllByLabelText(entranceExamMessages.requirementsEntrance.defaultMessage).length).toBe(0);
  });

  it('disables effort input and prerequisite dropdown when isEditable is false', () => {
    const { container, getByDisplayValue } = render(<RootWrapper {...props} isEditable={false} />);
    expect(getByDisplayValue(props.effort)).toBeDisabled();
    expect(container.querySelector('#prerequisiteDropdown')).toBeDisabled();
  });

  it('enables effort input when isEditable is true', () => {
    const { getByDisplayValue } = render(<RootWrapper {...props} isEditable />);
    expect(getByDisplayValue(props.effort)).not.toBeDisabled();
  });
});
