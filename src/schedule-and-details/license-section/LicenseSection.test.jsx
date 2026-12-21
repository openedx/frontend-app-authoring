import React from 'react';
import { render } from '@testing-library/react';
import { IntlProvider } from '@openedx/frontend-base';

import { courseDetailsMock } from '@src/schedule-and-details/__mocks__';
import messages from './messages';
import LicenseSection from '.';

const onChangeMock = jest.fn();

const RootWrapper = (props) => (
  <IntlProvider locale="en">
    <LicenseSection {...props} />
  </IntlProvider>
);

const props = {
  license: courseDetailsMock.license,
  onChange: onChangeMock,
};

describe('<LicenseSection />', () => {
  it('renders successfully', () => {
    const { getByText } = render(<RootWrapper {...props} />);
    expect(getByText(messages.licenseTitle.defaultMessage)).toBeInTheDocument();
    expect(getByText(messages.licenseDescription.defaultMessage)).toBeInTheDocument();
  });

  it('disables license type buttons when isEditable is false', () => {
    const { getAllByRole } = render(<RootWrapper {...props} isEditable={false} />);
    const buttons = getAllByRole('button');
    buttons.forEach((button) => expect(button).toBeDisabled());
  });

  it('enables license type buttons when isEditable is true', () => {
    const { getAllByRole } = render(<RootWrapper {...props} isEditable />);
    const buttons = getAllByRole('button');
    buttons.forEach((button) => expect(button).not.toBeDisabled());
  });
});
