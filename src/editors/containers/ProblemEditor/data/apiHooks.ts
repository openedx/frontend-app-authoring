import { useMutation } from '@tanstack/react-query';
import { camelCaseObject } from '@edx/frontend-platform';
import api from '@src/editors/data/services/cms/api';

interface ValidationResult {
  isValid: boolean;
  error?: string;
  preview?: string;
}

export const useValidateInputBlock = () =>
  useMutation({
    mutationFn: async (title: string): Promise<ValidationResult> => {
      try {
        const res = await api.validateBlockNumericInput({
          data: { formula: title },
        });
        return camelCaseObject(res.data);
      } catch (err: any) {
        return {
          isValid: false,
          error: err.response?.data?.error ?? 'Unknown error',
        };
      }
    },
  });
