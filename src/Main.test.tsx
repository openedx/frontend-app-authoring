import { getSiteConfig, IntlProvider } from '@openedx/frontend-base';
import { Helmet } from 'react-helmet';

import { initializeMocks, render, waitFor } from '@src/testUtils';

import Main, { authoringPageClassName } from './Main';

describe('Main', () => {
  beforeEach(() => {
    initializeMocks();
  });

  it('marks the page as Authoring\'s while it is mounted, and no longer once it is not', () => {
    expect(document.body).not.toHaveClass(authoringPageClassName);

    const { unmount } = render(<Main />);
    expect(document.body).toHaveClass(authoringPageClassName);

    unmount();
    expect(document.body).not.toHaveClass(authoringPageClassName);
  });

  it('leaves the other classes on `body` alone', () => {
    document.body.classList.add('org-example-other-app');

    const { unmount } = render(<Main />);
    unmount();

    expect(document.body).toHaveClass('org-example-other-app');
    document.body.classList.remove('org-example-other-app');
  });

  it('sets the fallback title from the message the existing translations are keyed by', async () => {
    render(
      <IntlProvider locale="es" messages={{ 'course-authoring.page.title': 'Autoría de cursos | {siteName}' }}>
        <Main />
      </IntlProvider>,
    );

    await waitFor(() => {
      expect(Helmet.peek().title).toEqual(`Autoría de cursos | ${getSiteConfig().siteName}`);
    });
  });
});
