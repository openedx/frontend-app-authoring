import { mergeSiteConfig, type RoleRouteObject } from '@openedx/frontend-base';
import { Outlet } from 'react-router-dom';

import { addTestApp, initializeMocks, renderRoutes, screen, userEvent } from '@src/testUtils';

import StudioTab from './StudioTab';

const sectionRole = 'org.example.role.section';
const pageRole = 'org.example.role.page';
const elsewhereRole = 'org.example.role.elsewhere';

const Layout = ({ newTab = false, role = sectionRole }: { newTab?: boolean; role?: string; }) => (
  <>
    <StudioTab id="the-tab" label="Section" role={role} sectionRoles={[sectionRole, pageRole]} newTab={newTab} />
    <Outlet />
  </>
);

const makeRoutes = (layout: JSX.Element): RoleRouteObject[] => [{
  element: layout,
  children: [
    { path: '/section', handle: { roles: [sectionRole] }, element: <p>Section page</p> },
    {
      path: '/page/:id',
      handle: { roles: [pageRole] },
      children: [{ path: 'child', element: <p>Child page</p> }],
    },
    { path: '/elsewhere', handle: { roles: [elsewhereRole] }, element: <p>Elsewhere</p> },
  ],
}];

describe('StudioTab', () => {
  beforeEach(() => {
    initializeMocks();
    addTestApp({ routes: makeRoutes(<Layout />) });
  });

  it('is current on its section\'s routes, and on their children', () => {
    renderRoutes(makeRoutes(<Layout />), '/page/1/child');

    const tab = screen.getByRole('link', { name: 'Section' });
    expect(tab).toHaveAttribute('aria-current', 'page');
    expect(tab).toHaveClass('nav-link', 'active');
    expect(tab).toHaveAttribute('id', 'the-tab');
  });

  it('is not current elsewhere, and goes to its role\'s route in the client', async () => {
    const user = userEvent.setup();
    const { router } = renderRoutes(makeRoutes(<Layout />), '/elsewhere');

    const tab = screen.getByRole('link', { name: 'Section' });
    expect(tab).not.toHaveAttribute('aria-current');
    expect(tab).not.toHaveClass('active');
    expect(tab).toHaveAttribute('href', '/section');

    await user.click(tab);
    expect(await screen.findByText('Section page')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/section');
    expect(screen.getByRole('link', { name: 'Section' })).toHaveAttribute('aria-current', 'page');
  });

  it('renders nothing when its role does not resolve', () => {
    renderRoutes(makeRoutes(<Layout role="org.example.role.missing" />), '/elsewhere');

    expect(screen.getByText('Elsewhere')).toBeInTheDocument();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('opens in a new tab, and says so to screen readers', () => {
    mergeSiteConfig({ externalRoutes: [{ role: 'org.example.role.external', url: 'https://example.com/x' }] });
    renderRoutes(makeRoutes(<Layout role="org.example.role.external" newTab />), '/elsewhere');

    const tab = screen.getByRole('link', { name: 'Section in a new tab' });
    expect(tab).toHaveAttribute('href', 'https://example.com/x');
    expect(tab).toHaveAttribute('target', '_blank');
    expect(tab).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
