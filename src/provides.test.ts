import { setActiveRouteRoles } from '@openedx/frontend-base';

import { authoringRole, studioHomeRole } from './constants';
import provides, { isStudioRoute, providesStudioRolesId } from './provides';
import { addTestApp } from './testUtils';

const otherAppRole = 'org.example.role.other';

afterEach(() => {
  setActiveRouteRoles([]);
});

describe('isStudioRoute', () => {
  beforeEach(() => {
    addTestApp({ provides });
  });

  it('is true on every Authoring route', () => {
    setActiveRouteRoles([authoringRole, studioHomeRole]);
    expect(isStudioRoute()).toBe(true);
  });

  it('is false on another app\'s route', () => {
    setActiveRouteRoles([otherAppRole]);
    expect(isStudioRoute()).toBe(false);
  });

  it('is true on another app\'s route when that app lists its role under the key', () => {
    addTestApp({ provides: { 'org.openedx.frontend.provides.authoring.studioRoles.v1': [otherAppRole] } });
    setActiveRouteRoles([otherAppRole]);
    expect(isStudioRoute()).toBe(true);
  });

  it('has the key\'s documented value', () => {
    expect(providesStudioRolesId).toBe('org.openedx.frontend.provides.authoring.studioRoles.v1');
  });
});
