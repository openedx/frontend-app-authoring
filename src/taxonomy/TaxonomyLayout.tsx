import { useMemo, useState } from 'react';
import { Outlet, ScrollRestoration } from 'react-router-dom';
import { Toast } from '@openedx/paragon';

import AlertError, { type AlertErrorProps } from '@src/generic/alert-error';
import { TaxonomyContext } from './common/context';

export const TaxonomyLayout = () => {
  // Use `setToastMessage` to show the toast.
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  // Use `setToastMessage` to show the alert.
  const [alertError, setAlertError] = useState<AlertErrorProps | null>(null);

  const context = useMemo(() => ({
    toastMessage,
    setToastMessage,
    alertError,
    setAlertError,
  }), []);

  return (
    <TaxonomyContext.Provider value={context}>
      <main className="bg-light-400">
        {alertError && (
          <AlertError
            {...alertError}
            onDismiss={() => setAlertError(null)}
          />
        )}
        <Outlet />
        {toastMessage && (
          <Toast
            show
            onClose={() => setToastMessage(null)}
            data-testid="taxonomy-toast"
          >
            {toastMessage}
          </Toast>
        )}
      </main>
      <ScrollRestoration />
    </TaxonomyContext.Provider>
  );
};
