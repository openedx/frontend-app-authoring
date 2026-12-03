import { Form } from '@openedx/paragon';

export interface StringInputProps {
  value?: string;
  name: string;
  displayName: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  placeholder?: string;
  disabled?: boolean;
}

const StringInput = ({
  value = '',
  name,
  displayName,
  onChange,
  onBlur,
  placeholder = '',
  disabled = false,
}: StringInputProps) => (
  <Form.Control
    type="text"
    value={value ?? ''}
    name={name}
    onChange={(e) => onChange(e.target.value)}
    onBlur={onBlur}
    aria-label={displayName || name}
    placeholder={placeholder}
    disabled={disabled}
  />
);

export default StringInput;
