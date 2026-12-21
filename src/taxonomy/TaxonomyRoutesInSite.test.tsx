import { Helmet } from 'react-helmet';
import type MockAdapter from 'axios-mock-adapter';
import type { QueryClient } from '@tanstack/react-query';
import { getSiteConfig, setSiteConfig } from '@openedx/frontend-base';

import { appId } from '@src/constants';
import { registerAuthoringQueryDefaults } from '@src/queryClient';
import {
  mockContentData,
  mockContentTaxonomyTagsData,
  mockTaxonomyListData,
  mockTaxonomyTagsData,
} from '@src/content-tags-drawer/data/api.mocks';
import routes from '@src/routes';
import {
  fireEvent,
  initializeMocks,
  renderRoutes,
  screen,
  waitFor,
  within,
} from '@src/testUtils';

import { apiUrls } from './data/api';
import { TaxonomyType } from './data/constants';
// The routes load these lazily. Importing them here keeps that load out of the tests' time limits.
import '@src/Main';
import '@src/pages/ContentTagsDrawerPage';
import './TaxonomyLayout';
import './TaxonomyListPage';
import './taxonomy-detail/TaxonomyDetailPage';
import './competency-management/CompetencyManagementPage';

const siteName = 'edX';
const taxonomyId = 1;
const taxonomyName = 'Test taxonomy';
const taxonomy = {
  id: taxonomyId,
  name: taxonomyName,
  export_id: 'test-taxonomy',
  description: 'This is a description',
  taxonomy_type: TaxonomyType.Competency,
  can_tag_object: true,
  can_change_taxonomy: true,
  can_delete_taxonomy: true,
  read_only: false,
  tags_count: 0,
};
const emptyTagList = {
  next: null,
  previous: null,
  count: 0,
  num_pages: 1,
  current_page: 1,
  start: 0,
  results: [],
};

let axiosMock: MockAdapter;
let queryClient: QueryClient;

/** Renders Authoring's routes at `path`, under the site's path. */
const renderAt = (path: string) => renderRoutes(routes, `/site/authoring${path}`, { basename: '/site' });

/** The page has exactly one `main` landmark. */
const expectOneMain = () => expect(screen.getAllByRole('main')).toHaveLength(1);

const expectTitle = (title: string) => waitFor(() => expect(Helmet.peek().title).toEqual(title));

describe('the taxonomy pages and the tags drawer, with Authoring mounted at /authoring in a site under /site', () => {
  beforeEach(() => {
    ({ axiosMock, queryClient } = initializeMocks());
    // The taxonomy layout restores the scroll position, which jsdom cannot do.
    jest.spyOn(window, 'scrollTo').mockImplementation(() => {});
    axiosMock.onGet(apiUrls.taxonomyList()).reply(200, { results: [taxonomy], can_add_taxonomy: true });
    axiosMock.onGet(/\/organizations/).reply(200, []);
    axiosMock.onGet(apiUrls.taxonomy(taxonomyId)).reply(200, taxonomy);
    axiosMock.onGet(new RegExp(`/taxonomies/${taxonomyId}/tags/`)).reply(200, emptyTagList);

    // Put Authoring's real routes in the site config, so its root route is at `/authoring` as in a real site.
    const siteConfig = getSiteConfig();
    setSiteConfig({
      ...siteConfig,
      basename: '/site',
      apps: (siteConfig.apps ?? []).map((app) => (app.appId === appId ? { ...app, routes } : app)),
    });
  });

  it('shows the taxonomy list, and goes to a taxonomy through the router', async () => {
    const { router } = renderAt('/taxonomies');

    const card = await screen.findByTestId(`taxonomy-card-${taxonomyId}`);
    expectOneMain();
    await expectTitle(`Taxonomies | ${siteName}`);
    expect(card).toHaveAttribute('href', `/site/authoring/taxonomy/${taxonomyId}`);

    fireEvent.click(card);
    await waitFor(() => expect(router.state.location.pathname).toBe(`/site/authoring/taxonomy/${taxonomyId}`));
    expect(await screen.findByRole('heading', { name: taxonomyName })).toBeInTheDocument();
    expectOneMain();
    await expectTitle(`${taxonomyName} | Taxonomies | ${siteName}`);
  });

  it('shows a taxonomy, with a breadcrumb back to the list under the site\'s path', async () => {
    renderAt(`/taxonomy/${taxonomyId}`);

    expect(await screen.findByRole('heading', { name: taxonomyName })).toBeInTheDocument();
    expectOneMain();
    await expectTitle(`${taxonomyName} | Taxonomies | ${siteName}`);
    const breadcrumb = screen.getByRole('navigation', { name: 'breadcrumb' });
    expect(within(breadcrumb).getByRole('link', { name: 'Taxonomies' })).toHaveAttribute(
      'href',
      '/site/authoring/taxonomies/',
    );
  });

  it('has one main while a taxonomy loads', async () => {
    axiosMock.onGet(apiUrls.taxonomy(taxonomyId)).reply(() => new Promise(() => {}));
    renderAt(`/taxonomy/${taxonomyId}`);

    expect(await screen.findByText('Loading...')).toBeInTheDocument();
    expectOneMain();
  });

  it('has one main when a taxonomy fails to load', async () => {
    // `Main` registers Authoring's query defaults, which retry a failed request after a delay. Register them here
    // first and turn retries off, as a site may. `Main` then leaves them alone, since they are registered once.
    registerAuthoringQueryDefaults(queryClient);
    queryClient.setQueryDefaults([appId], { retry: false });
    axiosMock.onGet(apiUrls.taxonomy(taxonomyId)).reply(500);
    renderAt(`/taxonomy/${taxonomyId}`);

    expect(await screen.findByTestId('connectionErrorAlert')).toBeInTheDocument();
    expectOneMain();
  });

  it('has one main at `taxonomy` alone, which shows the layout with no page in it', async () => {
    renderAt('/taxonomy');

    await waitFor(expectOneMain);
  });

  it('shows a competency taxonomy\'s competencies', async () => {
    renderAt(`/taxonomy/${taxonomyId}/competencies`);

    expect(await screen.findByRole('heading', { name: taxonomyName })).toBeInTheDocument();
    expectOneMain();
    await expectTitle(`${taxonomyName} | Competencies | ${siteName}`);
  });

  it('sends a taxonomy that has no competencies from its competencies page to its page', async () => {
    axiosMock.onGet(apiUrls.taxonomy(taxonomyId)).reply(200, { ...taxonomy, taxonomy_type: TaxonomyType.Tags });
    const { router } = renderAt(`/taxonomy/${taxonomyId}/competencies`);

    await waitFor(() => expect(router.state.location.pathname).toBe(`/site/authoring/taxonomy/${taxonomyId}`));
    expect(await screen.findByRole('heading', { name: taxonomyName })).toBeInTheDocument();
    expectOneMain();
    await expectTitle(`${taxonomyName} | Taxonomies | ${siteName}`);
  });

  describe('the tags drawer that legacy Studio frames', () => {
    beforeEach(() => {
      mockContentData.applyMock();
      mockContentTaxonomyTagsData.applyMock();
      mockTaxonomyListData.applyMock();
      mockTaxonomyTagsData.applyMock();
    });

    it('is a page of its own, for the content in its path', async () => {
      const contentId = mockContentTaxonomyTagsData.stagedTagsId;
      renderAt(`/tagging/components/widget/${contentId}`);

      expect(await screen.findByText(mockContentData.data.displayName)).toBeInTheDocument();
      expectOneMain();
      await expectTitle(`Manage tags | ${siteName}`);
    });
  });
});
