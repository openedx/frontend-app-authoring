import { CurrentAppProvider, useAppConfig } from '@openedx/frontend-base';
import { useQueryClient } from '@tanstack/react-query';

import { appId } from '@src/constants';
import { authoringQueryDefaults } from '@src/queryClient';
import { initializeMocks, render, screen } from '@src/testUtils';

import AuthoringWidgetProviders from './AuthoringWidgetProviders';

const Probe = () => {
  const appConfig = useAppConfig();
  const queryClient = useQueryClient();
  return (
    <>
      <span data-testid="support-url">{String(appConfig.SUPPORT_URL)}</span>
      <span data-testid="stale-time">{String(queryClient.getQueryDefaults([appId, 'anything']).staleTime)}</span>
    </>
  );
};

describe('AuthoringWidgetProviders', () => {
  it('makes Authoring the current app, under another app, and registers Authoring\'s query defaults', () => {
    initializeMocks();
    render(
      <CurrentAppProvider appId="org.example.app.other">
        <AuthoringWidgetProviders>
          <Probe />
        </AuthoringWidgetProviders>
      </CurrentAppProvider>,
    );

    // The test site's value for Authoring.
    expect(screen.getByTestId('support-url')).toHaveTextContent('https://support.edx.org');
    expect(screen.getByTestId('stale-time')).toHaveTextContent(String(authoringQueryDefaults.staleTime));
  });
});
