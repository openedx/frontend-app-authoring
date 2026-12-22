import { renderHook, waitFor } from '@testing-library/react';
import { getSiteConfig } from '@openedx/frontend-base';
import { initializeMocks, makeWrapper } from '@src/testUtils';
import { useValidateInputBlock } from './apiHooks';

const validateUrl = () => `${getSiteConfig().cmsBaseUrl}/api/contentstore/v2/validate/numerical-input/`;

describe('useValidateInputBlock', () => {
  let axiosMock: ReturnType<typeof initializeMocks>['axiosMock'];

  beforeEach(() => {
    ({ axiosMock } = initializeMocks());
  });

  test('posts the formula to Studio and returns the camel-cased result', async () => {
    axiosMock.onPost(validateUrl()).reply(200, { is_valid: true, preview: 'x+1' });

    const { result } = renderHook(() => useValidateInputBlock(), { wrapper: makeWrapper() });
    const testFormula = 'x + 1';
    result.current.mutate(testFormula);

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(axiosMock.history.post).toHaveLength(1);
    expect(JSON.parse(axiosMock.history.post[0].data)).toEqual({ formula: testFormula });
    expect(result.current.data).toEqual({ isValid: true, preview: 'x+1' });
  });

  test('returns the server error as an invalid result', async () => {
    axiosMock.onPost(validateUrl()).reply(400, { error: 'Bad formula' });

    const { result } = renderHook(() => useValidateInputBlock(), { wrapper: makeWrapper() });
    result.current.mutate('x +');

    await waitFor(() => {
      expect(result.current.isSuccess).toBe(true);
    });
    expect(result.current.data).toEqual({ isValid: false, error: 'Bad formula' });
  });
});
