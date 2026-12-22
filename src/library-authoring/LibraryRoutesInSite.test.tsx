import fetchMock from 'fetch-mock-jest';
import { getSiteConfig, setSiteConfig } from '@openedx/frontend-base';

import { appId } from '@src/constants';
import routes from '@src/routes';
import { mockContentSearchConfig } from '@src/search-manager/data/api.mock';
import studioHomeMock from '@src/studio-home/__mocks__/studioHomeMock';
import { getStudioHomeApiUrl } from '@src/studio-home/data/api';
import {
  fireEvent,
  initializeMocks,
  renderRoutes,
  screen,
  waitFor,
  within,
} from '@src/testUtils';

import mockResult from './__mocks__/library-search.json';
import {
  mockContentLibrary,
  mockGetCollectionMetadata,
  mockGetContainerMetadata,
  mockXBlockFields,
} from './data/api.mocks';
// The routes load these lazily: load them here, so that the test does not pay for it inside its time limit.
import '@src/Main';
import './LibraryLayout';
import './LibraryAuthoringPage';
import './collections/LibraryCollectionPage';

mockContentSearchConfig.applyMock();
mockContentLibrary.applyMock();
mockGetCollectionMetadata.applyMock();
mockGetContainerMetadata.applyMock();
mockXBlockFields.applyMock();

const searchEndpoint = 'http://mock.meilisearch.local/multi-search';
const { libraryId } = mockContentLibrary;
const libraryTitle = mockContentLibrary.libraryData.title;
/** The library's router path, under Authoring's root route. */
const libraryPath = `/authoring/library/${libraryId}`;

describe('the library pages, with Authoring mounted at /authoring in a site under /site', () => {
  beforeEach(() => {
    const { axiosMock } = initializeMocks();
    axiosMock.onGet(getStudioHomeApiUrl()).reply(200, studioHomeMock);

    // The Meilisearch client-side API uses fetch, not Axios.
    fetchMock.mockReset();
    fetchMock.post(searchEndpoint, (_url, req) => {
      const requestData = JSON.parse((req.body ?? '') as string);
      const newMockResult = { ...mockResult };
      newMockResult.results[0].query = requestData?.queries[0]?.q ?? '';
      // eslint-disable-next-line no-underscore-dangle, no-param-reassign
      newMockResult.results[0]?.hits.forEach((hit) => {
        hit._formatted = { ...hit };
      });
      return newMockResult;
    });

    // Authoring's real routes in the site config, so that its root route is at `/authoring`, as it is in a site.
    const siteConfig = getSiteConfig();
    setSiteConfig({
      ...siteConfig,
      basename: '/site',
      apps: (siteConfig.apps ?? []).map((app) => (app.appId === appId ? { ...app, routes } : app)),
    });
  });

  it('moves between the tabs, the sidebar and a collection in the router', async () => {
    const { router } = renderRoutes(routes, `/site${libraryPath}`, { basename: '/site' });
    // The address, with the site's path: the router's location keeps its basename.
    const currentPath = () => router.state.location.pathname;

    expect((await screen.findAllByText(libraryTitle))[0]).toBeInTheDocument();
    expect(screen.getAllByRole('main')).toHaveLength(1);

    // The tabs.
    fireEvent.click(screen.getByRole('tab', { name: 'Components' }));
    await waitFor(() => expect(currentPath()).toBe(`/site${libraryPath}/components`));
    expect(screen.getByRole('tab', { name: 'Components' })).toHaveAttribute('aria-selected', 'true');

    fireEvent.click(screen.getByRole('tab', { name: 'Collections' }));
    await waitFor(() => expect(currentPath()).toBe(`/site${libraryPath}/collections`));

    // Selecting a collection opens it in the sidebar, and puts it in the address.
    fireEvent.click(await screen.findByText('Collection 1'));
    await waitFor(() => expect(currentPath()).toBe(`/site${libraryPath}/collections/col1`));
    const sidebar = await screen.findByTestId('library-sidebar');

    // Opening it goes to the collection's page.
    fireEvent.click(within(sidebar).getByRole('button', { name: 'Open' }));
    await waitFor(() => expect(currentPath()).toBe(`/site${libraryPath}/collection/col1`));

    // Its breadcrumbs link back to the library's pages, under the site's path.
    const allCollections = await screen.findByRole('link', { name: 'All Collections' });
    expect(allCollections).toHaveAttribute('href', `/site${libraryPath}/collections`);
    expect(screen.getByRole('link', { name: libraryTitle })).toHaveAttribute('href', `/site${libraryPath}`);

    fireEvent.click(allCollections);
    await waitFor(() => expect(currentPath()).toBe(`/site${libraryPath}/collections`));

    // Back to the first tab.
    fireEvent.click(await screen.findByRole('tab', { name: 'All Content' }));
    await waitFor(() => expect(currentPath()).toBe(`/site${libraryPath}`));
    expect(screen.getAllByRole('main')).toHaveLength(1);
  });
});
