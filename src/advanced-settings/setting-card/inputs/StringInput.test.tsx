import userEvent from '@testing-library/user-event';
import { render, initializeMocks } from '@src/testUtils';
import StringInput, { type StringInputProps } from './StringInput';

const renderInput = (props: Partial<StringInputProps> = {}) =>
  render(
    <StringInput name="displayName" displayName="Display Name" onChange={jest.fn()} onBlur={jest.fn()} {...props} />,
  );

describe('<StringInput />', () => {
  let user: ReturnType<typeof userEvent.setup>;

  beforeEach(() => {
    initializeMocks();
    user = userEvent.setup();
  });

  it('renders with the correct value', () => {
    const { getByRole } = renderInput({ value: 'My Course', onChange: jest.fn() });
    expect(getByRole('textbox')).toHaveValue('My Course');
  });

  it('renders empty when value is an empty string', () => {
    const { getByRole } = renderInput({ value: '', onChange: jest.fn() });
    expect(getByRole('textbox')).toHaveValue('');
  });

  it('calls onChange with the new value when text is entered', async () => {
    const onChange = jest.fn();
    const { getByRole } = renderInput({ value: '', onChange });
    await user.click(getByRole('textbox'));
    await user.paste('New Course Name');
    expect(onChange).toHaveBeenCalledWith('New Course Name');
  });

  it('calls onChange on every keystroke', async () => {
    const onChange = jest.fn();
    const { getByRole } = renderInput({ value: 'My', onChange });
    await user.type(getByRole('textbox'), ' C');
    expect(onChange).toHaveBeenCalledTimes(2);
  });

  it('calls onBlur when focus leaves the field', async () => {
    const onBlur = jest.fn();
    const { getByRole } = renderInput({ value: 'My Course', onChange: jest.fn(), onBlur });
    await user.click(getByRole('textbox'));
    await user.tab();
    expect(onBlur).toHaveBeenCalled();
  });

  it('does not call onBlur when the field is changed (only on focus loss)', async () => {
    const onBlur = jest.fn();
    const { getByRole } = renderInput({ value: '', onChange: jest.fn(), onBlur });
    await user.type(getByRole('textbox'), 'typing...');
    expect(onBlur).not.toHaveBeenCalled();
  });

  it('renders with empty value when no value prop is provided', () => {
    // Covers the default value='' parameter branch (L13).
    const { getByRole } = renderInput({ onChange: jest.fn() });
    expect(getByRole('textbox')).toHaveValue('');
  });

  it('uses name as aria-label when displayName is empty', () => {
    // Covers the displayName || name fallback branch (L26).
    const { getByRole } = renderInput({ value: 'test', onChange: jest.fn(), displayName: '' });
    expect(getByRole('textbox')).toHaveAttribute('aria-label', 'displayName');
  });

  it('renders with empty value when value is null', () => {
    // Covers the `value ?? ""` null branch (L22).
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { getByRole } = renderInput({ value: null as any, onChange: jest.fn() });
    expect(getByRole('textbox')).toHaveValue('');
  });

  it('is disabled when disabled is true', () => {
    const { getByRole } = renderInput({ value: 'abc', onChange: jest.fn(), disabled: true });
    expect(getByRole('textbox')).toBeDisabled();
  });
});
