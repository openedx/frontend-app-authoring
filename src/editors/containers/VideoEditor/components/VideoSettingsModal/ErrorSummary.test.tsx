import {
  render,
  screen,
  initializeMocks,
} from '@src/testUtils';

import { ErrorContext } from '../../hooks';
import * as mod from './ErrorSummary';

const { ErrorSummary } = mod;

describe('ErrorSummary', () => {
  const errors = {
    widgetWithError: [{ err1: 'mSg', err2: 'msG2' }, jest.fn()],
    widgetWithNoError: [{}, jest.fn()],
  };
  beforeEach(() => {
    initializeMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('renders', () => {
    // The component reads the errors from the context the video editor provides.
    const renderWithErrors = (value) =>
      render(
        <ErrorContext.Provider value={value}>
          <ErrorSummary />
        </ErrorContext.Provider>,
      );

    test('renders as expected when there are no errors', () => {
      renderWithErrors({ widgetWithNoError: errors.widgetWithNoError });
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    test('snapshots: renders as expected when there are errors', () => {
      renderWithErrors(errors);
      expect(screen.getByRole('alert')).toBeInTheDocument();
    });
  });

  describe('hasNoError', () => {
    it('returns true', () => {
      expect(mod.hasNoError(errors.widgetWithError)).toEqual(false);
    });
    it('returns false', () => {
      expect(mod.hasNoError(errors.widgetWithNoError)).toEqual(true);
    });
  });

  describe('showAlert', () => {
    it('returns true', () => {
      expect(mod.showAlert(errors)).toEqual(true);
    });
    it('returns false', () => {
      expect(mod.showAlert({ widgetWithNoError: errors.widgetWithNoError })).toEqual(false);
    });
  });
});
