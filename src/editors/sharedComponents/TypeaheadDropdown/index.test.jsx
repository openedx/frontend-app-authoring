import { useState } from 'react';
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import '@testing-library/jest-dom';
import TypeaheadDropdown from '.';

jest.unmock('@openedx/paragon');
jest.unmock('@openedx/paragon/icons');

const defaultProps = {
  as: 'input',
  name: 'OrganizationDropdown',
  floatingLabel: 'floatingLabel text',
  options: null,
  handleFocus: null,
  handleChange: null,
  handleBlur: null,
  value: null,
  errorMessage: null,
  errorCode: null,
  readOnly: false,
  noOptionsMessage: 'No options',
};
const renderComponent = (props) => render(<TypeaheadDropdown {...props} />);
/** Holds the value like a real parent does. */
const ControlledDropdown = ({ initialValue, options }) => {
  const [value, setValue] = useState(initialValue);
  return <TypeaheadDropdown {...defaultProps} value={value} options={options} handleChange={setValue} />;
};

describe('common/OrganizationDropdown.jsx', () => {
  it('renders component without error', () => {
    renderComponent(defaultProps);
    expect(screen.getByText(defaultProps.floatingLabel)).toBeVisible();
  });
  it('handles element focus', () => {
    const mockHandleFocus = jest.fn();
    const newProps = { ...defaultProps, handleFocus: mockHandleFocus };
    renderComponent(newProps);
    const formInput = screen.getByTestId('formControl');
    fireEvent.focus(formInput);
    expect(mockHandleFocus).toHaveBeenCalled();
  });
  it('handles element blur', () => {
    const mockHandleBlur = jest.fn();
    const newProps = { ...defaultProps, handleBlur: mockHandleBlur };
    renderComponent(newProps);
    const formInput = screen.getByTestId('formControl');
    fireEvent.focus(formInput);
    fireEvent.focusOut(formInput);
    expect(mockHandleBlur).toHaveBeenCalled();
  });
  it('renders component with options', async () => {
    const newProps = { ...defaultProps, options: ['opt2', 'opt1'] };
    renderComponent(newProps);
    const formInput = screen.getByTestId('formControl');
    await waitFor(() => fireEvent.click(formInput));
    const optionsList = within(screen.getByTestId('dropdown-container')).getAllByRole('button');
    expect(optionsList.length).toEqual(newProps.options.length);
  });
  it('selects option', () => {
    const newProps = { ...defaultProps, options: ['opt1', 'opt2'] };
    renderComponent(newProps);
    const formInput = screen.getByTestId('formControl');
    fireEvent.click(formInput);
    const optionsList = within(screen.getByTestId('dropdown-container')).getAllByRole('button');
    fireEvent.click(optionsList.at([0]));
    expect(formInput.value).toEqual(newProps.options[0]);
  });
  it('toggles options list', async () => {
    const newProps = { ...defaultProps, options: ['opt1', 'opt2'] };
    renderComponent(newProps);
    const optionsList = within(screen.getByTestId('dropdown-container')).queryAllByRole('button');
    expect(optionsList.length).toEqual(0);
    await act(async () => {
      fireEvent.click(screen.getByTestId('expand-more-button'));
    });
    expect(
      within(screen.getByTestId('dropdown-container'))
        .queryAllByRole('button').length,
    ).toEqual(newProps.options.length);
    await act(async () => {
      fireEvent.click(screen.getByTestId('expand-less-button'));
    });
    expect(
      within(screen.getByTestId('dropdown-container'))
        .queryAllByRole('button').length,
    ).toEqual(0);
  });
  it('shows options list depends on field value', async () => {
    const user = userEvent.setup();
    const newProps = { ...defaultProps, options: ['opt1', 'opt2'] };
    renderComponent(newProps);
    const formInput = screen.getByTestId('formControl');
    fireEvent.focus(formInput);
    await user.type(formInput, 'opt1');
    expect(
      within(screen.getByTestId('dropdown-container'))
        .queryAllByRole('button').length,
    ).toEqual(1);
  });
  it('closes options list on click outside', async () => {
    const user = userEvent.setup();
    const newProps = { ...defaultProps, options: ['opt1', 'opt2'] };
    renderComponent(newProps);
    const formInput = screen.getByTestId('formControl');
    fireEvent.click(formInput);
    expect(
      within(screen.getByTestId('dropdown-container'))
        .queryAllByRole('button').length,
    ).toEqual(2);
    await user.click(document.body);
    expect(
      within(screen.getByTestId('dropdown-container'))
        .queryAllByRole('button').length,
    ).toEqual(0);
  });
  describe('displays the value', () => {
    it('when mounted with the value and the options', () => {
      renderComponent({ ...defaultProps, value: 'edX', options: ['edX'] });
      expect(screen.getByRole('textbox')).toHaveValue('edX');
    });
    it('when the value arrives before the options', () => {
      const { rerender } = renderComponent({ ...defaultProps, options: [] });
      rerender(<TypeaheadDropdown {...defaultProps} value="edX" options={[]} />);
      rerender(<TypeaheadDropdown {...defaultProps} value="edX" options={['edX']} />);
      expect(screen.getByRole('textbox')).toHaveValue('edX');
    });
    it('when the value and the options arrive in the same update', () => {
      const { rerender } = renderComponent({ ...defaultProps, options: [] });
      rerender(<TypeaheadDropdown {...defaultProps} value="edX" options={['edX']} />);
      expect(screen.getByRole('textbox')).toHaveValue('edX');
    });
    it('when the value is not in the options', () => {
      const { rerender } = renderComponent({ ...defaultProps, options: ['org'] });
      rerender(<TypeaheadDropdown {...defaultProps} value="edX" options={['org']} />);
      expect(screen.getByRole('textbox')).toHaveValue('edX');
    });
    it('shows typed text that is not in the options, and keeps it when they arrive later', async () => {
      const user = userEvent.setup();
      const { rerender } = render(<ControlledDropdown initialValue="" options={[]} />);
      await user.type(screen.getByRole('textbox'), 'my');
      rerender(<ControlledDropdown initialValue="" options={['edX']} />);
      expect(screen.getByRole('textbox')).toHaveValue('my');
    });
    it('keeps a cleared field empty when the options arrive later', async () => {
      const user = userEvent.setup();
      const { rerender } = render(<ControlledDropdown initialValue="edX" options={['edX']} />);
      expect(screen.getByRole('textbox')).toHaveValue('edX');
      await user.clear(screen.getByRole('textbox'));
      rerender(<ControlledDropdown initialValue="edX" options={['edX', 'org']} />);
      expect(screen.getByRole('textbox')).toHaveValue('');
    });
  });
  describe('empty options list', () => {
    it('shows empty options list depends on field value', async () => {
      const user = userEvent.setup();
      const newProps = { ...defaultProps, options: ['opt1', 'opt2'] };
      renderComponent(newProps);
      const formInput = screen.getByTestId('formControl');
      fireEvent.focus(formInput);
      await user.type(formInput, '3');
      const noOptionsList = within(screen.getByTestId('dropdown-container')).getByText('No options');
      const addButton = within(screen.getByTestId('dropdown-container')).queryByTestId('add-option-button');
      expect(noOptionsList).toBeVisible();
      expect(addButton).toBeNull();
    });
    it('shows empty options list with add option button', async () => {
      const newProps = {
        ...defaultProps,
        options: ['opt1', 'opt2'],
        allowNewOption: true,
        newOptionButtonLabel: 'Add new option',
        addNewOption: jest.fn(),
      };
      const user = userEvent.setup();
      renderComponent(newProps);
      const formInput = screen.getByTestId('formControl');
      fireEvent.focus(formInput);
      await user.type(formInput, '3');
      const noOptionsList = within(screen.getByTestId('dropdown-container')).getByText('No options');
      expect(noOptionsList).toBeVisible();
      const addButton = within(screen.getByTestId('dropdown-container')).getByTestId('add-option-button');
      expect(addButton).toHaveTextContent(newProps.newOptionButtonLabel);
    });
  });
});
