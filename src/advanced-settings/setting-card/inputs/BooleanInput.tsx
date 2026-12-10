import { Form } from '@openedx/paragon';

export interface BooleanInputProps {
  value: boolean;
  name: string;
  displayName: string;
  onChange: (value: boolean) => void;
  disabled?: boolean;
}

const BooleanInput = ({
  value,
  name,
  displayName,
  onChange,
  disabled = false,
}: BooleanInputProps) => (
  <Form.Switch
    id={`setting-bool-${name}`}
    checked={!!value}
    onChange={(e) => onChange(e.target.checked)}
    aria-label={displayName || name}
    className="m-0"
    disabled={disabled}
  />
);

export default BooleanInput;
