import { App } from '@openedx/frontend-base';

import { defaultConfig } from './config';
import { appId } from './constants';
import provides from './provides';
import routes from './routes';
import slots from './slots';

const app: App = {
  appId,
  // Every key Authoring reads, with its default: see `src/config.ts`.
  defaultConfig: { ...defaultConfig },
  routes,
  provides,
  slots,
};

export default app;
