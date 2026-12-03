import {
  fireEvent,
  initializeMocks,
  render,
  screen,
  userEvent,
  waitFor,
} from '@src/testUtils';

import SettingCard, { type SettingCardProps } from './SettingCard';
import messages from './messages';

// Avoid pulling in CodeMirror for JSON-type cards; SettingCard behaviour is
// what we're testing here, not JsonInput internals.
jest.mock('./inputs/JsonInput', () => jest.fn(() => <div data-testid="json-input" />));

const setEdited = jest.fn();
const showSaveSettingsPrompt = jest.fn();
const setIsEditableState = jest.fn();
const handleBlur = jest.fn();

const settingData = {
  deprecated: false,
  help: 'This is a help message',
  displayName: 'Setting Name',
  value: 'Setting Value',
};

const enumSettingData = {
  deprecated: false,
  help: 'help',
  displayName: 'Show Answer',
  value: 'always',
  type: 'String',
  options: [
    { value: 'always', displayName: 'Always' },
    { value: 'never', displayName: 'Never' },
    { value: 'past_due', displayName: 'Past Due' },
  ],
};

const renderComponent = (props: Partial<SettingCardProps> = {}) =>
  render(
    <SettingCard
      name="settingName"
      setEdited={setEdited}
      setIsEditableState={setIsEditableState}
      showSaveSettingsPrompt={showSaveSettingsPrompt}
      settingData={settingData}
      handleBlur={handleBlur}
      isEditableState
      saveSettingsPrompt={false}
      {...props}
    />,
  );

describe('<SettingCard />', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('renders the setting card with the provided data', () => {
    renderComponent();
    expect(screen.getByText(/Setting Name/i)).toBeInTheDocument();
    expect(screen.getByRole('textbox')).toHaveValue(settingData.value);
  });

  it('displays the deprecated status when the setting is deprecated', () => {
    renderComponent({
      settingData: { ...settingData, deprecated: true },
      isEditableState: false,
      saveSettingsPrompt: true,
    });
    expect(screen.getByText(messages.deprecated.defaultMessage)).toBeInTheDocument();
  });

  it('does not display the deprecated status when the setting is not deprecated', () => {
    renderComponent();
    expect(screen.queryByText(messages.deprecated.defaultMessage)).toBeNull();
  });

  // --- Input type rendering ---

  it('renders a toggle switch for boolean settings', () => {
    renderComponent({
      name: 'selfPaced',
      settingData: { deprecated: false, help: 'help', displayName: 'Self Paced', value: true },
      isEditableState: false,
    });
    expect(screen.getByRole('switch')).toBeChecked();
  });

  it('renders a number input for numeric settings', () => {
    renderComponent({
      name: 'maxAttempts',
      settingData: { deprecated: false, help: 'help', displayName: 'Max Attempts', value: 5 },
      isEditableState: false,
    });
    expect(screen.getByRole('textbox')).toHaveValue('5');
  });

  it('renders a select for enum settings', () => {
    renderComponent({ name: 'showanswer', settingData: enumSettingData, isEditableState: false });
    expect(screen.getByRole('combobox')).toHaveValue('always');
  });

  it('renders a JSON editor for array/object settings', () => {
    renderComponent({
      name: 'allowedExtensions',
      settingData: { deprecated: false, help: 'help', displayName: 'Allowed Extensions', value: ['pdf'] },
      isEditableState: false,
    });
    expect(screen.getByTestId('json-input')).toBeInTheDocument();
  });

  // --- handleImmediateChange: boolean and enum commit on change, not blur ---

  it('calls setEdited immediately when a boolean setting is toggled', async () => {
    const user = userEvent.setup();
    renderComponent({
      name: 'selfPaced',
      settingData: { deprecated: false, help: 'help', displayName: 'Self Paced', value: false },
      isEditableState: false,
    });
    await user.click(screen.getByRole('switch'));
    expect(setEdited).toHaveBeenCalled();
    expect(handleBlur).toHaveBeenCalled();
  });

  it('calls setEdited immediately when an enum setting is changed', async () => {
    const user = userEvent.setup();
    renderComponent({ name: 'showanswer', settingData: enumSettingData, isEditableState: false });
    await user.selectOptions(screen.getByRole('combobox'), 'never');
    expect(setEdited).toHaveBeenCalled();
    expect(handleBlur).toHaveBeenCalled();
  });

  // --- getDisplayValue catch branch ---

  it('falls back to raw value when JSON.parse throws in getDisplayValue', () => {
    // value: undefined → initialValue = JSON.stringify(undefined) = undefined
    // JSON.parse(undefined) throws → catch returns raw
    renderComponent({
      settingData: { deprecated: false, help: 'help', displayName: 'Setting Name', value: undefined },
      isEditableState: false,
    });
    // StringInput renders with '' as fallback (undefined → default prop value)
    expect(screen.getByRole('textbox')).toHaveValue('');
  });

  it('calls setEdited on blur', async () => {
    const user = userEvent.setup();
    renderComponent();
    const inputBox = screen.getByRole('textbox');
    fireEvent.focus(inputBox);
    await user.clear(inputBox);
    await user.type(inputBox, '3, 2, 1');
    await waitFor(() => {
      expect(inputBox).toHaveValue('3, 2, 1');
    });
    await user.tab(); // blur off of the input.
    await waitFor(() => {
      expect(setEdited).toHaveBeenCalled();
      expect(handleBlur).toHaveBeenCalled();
    });
  });

  // --- disabled (user without permission to manage advanced settings) ---

  it('disables the setting input when `disabled` is true', () => {
    renderComponent({ disabled: true });
    expect(screen.getByLabelText(/Setting Name/i)).toBeDisabled();
  });

  it('disables the boolean switch when `disabled` is true', () => {
    renderComponent({
      name: 'selfPaced',
      settingData: { deprecated: false, help: 'help', displayName: 'Self Paced', value: true },
      disabled: true,
    });
    expect(screen.getByRole('switch')).toBeDisabled();
  });

  it('disables the number input when `disabled` is true', () => {
    renderComponent({
      name: 'maxAttempts',
      settingData: { deprecated: false, help: 'help', displayName: 'Max Attempts', value: 5 },
      disabled: true,
    });
    expect(screen.getByRole('textbox')).toBeDisabled();
  });

  it('disables the enum select when `disabled` is true', () => {
    renderComponent({ name: 'showanswer', settingData: enumSettingData, disabled: true });
    expect(screen.getByRole('combobox')).toBeDisabled();
  });
});
