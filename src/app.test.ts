import { providesChromelessRolesId } from '@openedx/frontend-base';

import { authoringApp } from './index';
import { defaultConfig } from './config';
import { authoringEditorRole, authoringEmbedRole, authoringRole } from './constants';
import routes from './routes';
import slots from './slots';

describe('authoringApp', () => {
  it('has the Authoring app ID', () => {
    expect(authoringApp.appId).toBe('org.openedx.frontend.app.authoring');
  });

  it('lists every config key Authoring reads, with its default', () => {
    expect(authoringApp.defaultConfig).toEqual(defaultConfig);
  });

  it('renders the editor and embed routes without the site chrome', () => {
    expect(authoringApp.provides).toEqual({
      [providesChromelessRolesId]: [authoringEditorRole, authoringEmbedRole],
    });
  });

  it('declares its routes and slot operations', () => {
    expect(authoringApp.routes).toBe(routes);
    expect(authoringApp.slots).toBe(slots);
  });

  it('mounts at /authoring, with the authoring role', () => {
    const [main] = authoringApp.routes ?? [];
    expect(authoringApp.routes).toHaveLength(1);
    expect(main.path).toBe('authoring');
    expect(main.handle?.roles).toEqual([authoringRole]);
  });

  it('wraps nothing around the other apps of the site', () => {
    expect(authoringApp.providers).toBeUndefined();
  });
});
