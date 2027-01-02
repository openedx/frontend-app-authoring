import { ChangeEvent } from 'react';
import { Form } from '@openedx/paragon';

export interface NumberInputProps {
  value?: number | string | null;
  name: string;
  displayName: string;
  onChange: (value: string) => void;
  onBlur: () => void;
  placeholder?: string;
  disabled?: boolean;
}

const NumberInput = ({
  value = '',
  name,
  displayName,
  onChange,
  onBlur,
  placeholder = '',
  disabled = false,
}: NumberInputProps) => {
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const filtered = e.target.value.replace(/[^0-9.-]/g, '');
    if (filtered !== String(value ?? '')) {
      onChange(filtered);
    }
  };

  return (
    <Form.Control
      type="text"
      inputMode="numeric"
      value={value ?? ''}
      name={name}
      onChange={handleChange}
      onBlur={onBlur}
      aria-label={displayName || name}
      placeholder={placeholder}
      disabled={disabled}
    />
  );
};

export default NumberInput;
