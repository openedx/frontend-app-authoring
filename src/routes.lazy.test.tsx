import type { RoleRouteObject } from '@openedx/frontend-base';

import { initializeMocks } from '@src/testUtils';

import routes from './routes';

// Unlike `routes.test.tsx`, which mocks every page, these load the real modules: each lazy route's code, as the
// browser loads it on the way to the page.

const lazyRoutes = (list: RoleRouteObject[]): RoleRouteObject[] =>
  list.flatMap((route) => [...(route.lazy ? [route] : []), ...lazyRoutes(route.children ?? [])]);

/** A function component, or a `memo()` or `forwardRef()` one. */
const isComponent = (value: unknown) =>
  typeof value === 'function' || (typeof value === 'object' && value !== null && '$$typeof' in value);

describe('the lazy routes', () => {
  beforeEach(() => {
    initializeMocks();
  });

  const loaded = lazyRoutes(routes);

  it('are found in the tree', () => {
    expect(loaded.length).toBeGreaterThan(40);
  });

  it.each(loaded.map((route) => [route.id, route]))('%s loads its component', async (_id, route) => {
    const lazy = route.lazy as () => Promise<Record<string, unknown>>;
    const result = await lazy();
    // A route's `lazy()` gives its component, and nothing else.
    expect(Object.keys(result)).toEqual(['Component']);
    expect(isComponent(result.Component)).toBe(true);
  });
});
