import { getSiteConfig } from '@openedx/frontend-base';
import { Helmet } from 'react-helmet';

import { initializeMocks, render, screen, waitFor } from '@src/testUtils';
import AccessibilityPage from './index';

const renderComponent = () => render(<AccessibilityPage />);

describe('<AccessibilityPolicyPage />', () => {
  describe('renders', () => {
    beforeEach(async () => {
      initializeMocks();
    });
    it('contains the policy body', () => {
      renderComponent();
      expect(screen.getByText('Individualized Accessibility Process for Course Creators')).toBeVisible();
    });

    it('is one main landmark with the document title', async () => {
      renderComponent();
      expect(screen.getAllByRole('main')).toHaveLength(1);
      await waitFor(() =>
        expect(Helmet.peek().title).toEqual(`Studio Accessibility Policy| ${getSiteConfig().siteName}`)
      );
    });

    it('has no feedback form: requests go by email', () => {
      renderComponent();
      expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
      expect(screen.queryByRole('button')).not.toBeInTheDocument();
      expect(screen.getByText(/We welcome your feedback/)).not.toHaveTextContent('form');
    });
  });
});
