import { App } from '@openedx/frontend-base';

import { appDefaultConfig } from './config';
import { appId } from './constants';
import provides from './provides';
import routes from './routes';
import slots from './slots';

const app: App = {
  appId,
  // The keys Authoring reads, with their defaults, but for the array ones: see `src/config.ts`.
  defaultConfig: { ...appDefaultConfig },
  routes,
  provides,
  slots,
};

export default app;
