import fetchMock from 'fetch-mock-jest';
import { cloneDeep } from 'lodash';
import MockAdapter from 'axios-mock-adapter/types';
import { getSiteConfig } from '@openedx/frontend-base';
import { Helmet } from 'react-helmet';

import {
  fireEvent,
  initializeMocks,
  render,
  screen,
  waitFor,
  within,
} from '@src/testUtils';
import mockResult from '../__mocks__/collection-search.json';
import {
  mockContentLibrary,
  mockXBlockFields,
  mockGetCollectionMetadata,
  mockGetContainerMetadata,
} from '../data/api.mocks';
import { mockContentSearchConfig, mockGetBlockTypes } from '@src/search-manager/data/api.mock';
import { mockClipboardEmpty } from '@src/generic/data/api.mock';
import { LibraryProvider } from '../common/context/LibraryContext';
import { ComponentPicker } from '../component-picker';
import { allLibraryPageTabs } from '../routes';
import { renderLibraryRoutes } from '../testUtils';
import { ContentTagsDrawer } from '@src/content-tags-drawer';
import {
  getLibraryCollectionItemsApiUrl,
  getLibraryContainersApiUrl,
} from '../data/api';

let axiosMock: MockAdapter;
let mockShowToast;

mockClipboardEmpty.applyMock();
mockGetCollectionMetadata.applyMock();
mockContentSearchConfig.applyMock();
mockGetBlockTypes.applyMock();
mockContentLibrary.applyMock();
mockXBlockFields.applyMock();
mockGetContainerMetadata.applyMock();

const searchEndpoint = 'http://mock.meilisearch.local/multi-search';
const libraryTitle = mockContentLibrary.libraryData.title;
const mockCollection = {
  collectionId: mockResult.results[0].hits[5].block_id,
  collectionNeverLoads: mockGetCollectionMetadata.collectionIdLoading,
  collectionNoComponents: 'collection-no-components',
  collectionEmpty: mockGetCollectionMetadata.collectionIdError,
};

const { title } = mockGetCollectionMetadata.collectionData;
jest.mock('@src/content-tags-drawer/ContentTagsDrawer', () => jest.fn(() => <div>Mocked ContentTagsDrawer</div>));

describe('<LibraryCollectionPage />', () => {
  beforeEach(() => {
    const mocks = initializeMocks();
    axiosMock = mocks.axiosMock;
    mockShowToast = mocks.mockShowToast;
    fetchMock.mockReset();

    // The Meilisearch client-side API uses fetch, not Axios.
    fetchMock.post(searchEndpoint, (_url, req) => {
      const requestData = JSON.parse((req.body ?? '') as string);
      const query = requestData?.queries[0]?.q ?? '';
      const mockResultCopy = cloneDeep(mockResult);
      // We have to replace the query (search keywords) in the mock results with the actual query,
      // because otherwise Instantsearch will update the UI and change the query,
      // leading to unexpected results in the test cases.
      mockResultCopy.results[0].query = query;
      // And fake the required '_formatted' fields; it contains the highlighting <mark>...</mark> around matched words
      // eslint-disable-next-line no-underscore-dangle, no-param-reassign
      mockResultCopy.results[0]?.hits.forEach((hit) => {
        hit._formatted = { ...hit };
      });
      const collectionQueryId = requestData?.queries[0]?.filter?.[2]?.split('collections.key = "')[1].split('"')[0];
      switch (collectionQueryId) {
        case mockCollection.collectionNeverLoads:
          return new Promise<any>(() => {});
        case mockCollection.collectionEmpty:
          mockResultCopy.results[0].hits = [];
          mockResultCopy.results[0].totalHits = 0;
          break;
        case mockCollection.collectionNoComponents:
          mockResultCopy.results[0].hits = [];
          mockResultCopy.results[0].totalHits = 0;
          mockResultCopy.results[1].facetDistribution.block_type = {};
          break;
        default:
          break;
      }
      return mockResultCopy;
    });
  });

  const renderLibraryCollectionPage = async (collectionId?: string, libraryId?: string) => {
    const libId = libraryId || mockContentLibrary.libraryId;
    const colId = collectionId || mockCollection.collectionId;
    renderLibraryRoutes(`/library/${libId}/collection/${colId}`);

    if (![mockCollection.collectionNeverLoads, mockCollection.collectionEmpty].includes(colId)) {
      await waitFor(() => {
        expect(fetchMock).toHaveFetchedTimes(1, searchEndpoint, 'post');
      });
    }
  };

  it('shows the spinner before the query is complete', async () => {
    // This mock will never return data about the collection (it loads forever):
    await renderLibraryCollectionPage(mockCollection.collectionNeverLoads);
    const spinner = screen.getByRole('status');
    expect(spinner.textContent).toEqual('Loading...');
    expect(screen.getAllByRole('main')).toHaveLength(1);
  });

  it('shows an error component if no collection returned', async () => {
    // This mock will simulate incorrect collection id
    await renderLibraryCollectionPage(mockCollection.collectionEmpty);
    const errorMessage = 'Mocked request failed with status code 404{ "detail": "Not found." }';
    expect(await screen.findByRole('alert')).toHaveTextContent(errorMessage);
    expect(screen.getAllByRole('main')).toHaveLength(1);
  });

  it('shows collection data', async () => {
    await renderLibraryCollectionPage();
    expect(await screen.findByText('All Collections')).toBeInTheDocument();
    expect((await screen.findAllByText(libraryTitle))[0]).toBeInTheDocument();
    expect((await screen.findAllByText(title))[0]).toBeInTheDocument();
    expect(Helmet.peek().title).toEqual(`${libraryTitle} | ${getSiteConfig().siteName}`);
    expect(screen.getAllByRole('main')).toHaveLength(1);

    // "Recently Modified" sort shown
    expect(screen.getAllByText('Recently Modified').length).toEqual(1);

    expect((await screen.findAllByText('Introduction to Testing'))[0]).toBeInTheDocument();
    // Content header with count
    expect(await screen.findByText('Content (5)')).toBeInTheDocument();
  });

  it('leaves the title and the main landmark to the page that shows it in the component picker', async () => {
    const PageWithPicker = () => (
      <>
        <Helmet>
          <title>Page with a picker</title>
        </Helmet>
        <main>
          <LibraryProvider libraryId={mockContentLibrary.libraryId}>
            <ComponentPicker libraryId={mockContentLibrary.libraryId} visibleTabs={allLibraryPageTabs} />
          </LibraryProvider>
        </main>
      </>
    );
    // The library provider takes the collection from the address, as it does on the library's pages.
    render(<PageWithPicker />, {
      path: '/library/:libraryId/collection/:collectionId',
      params: { libraryId: mockContentLibrary.libraryId, collectionId: mockCollection.collectionId },
    });

    expect((await screen.findAllByText(title))[0]).toBeInTheDocument();
    expect(await screen.findByText('Back to Library')).toBeInTheDocument();
    expect(Helmet.peek().title).toEqual('Page with a picker');
    expect(screen.getAllByRole('main')).toHaveLength(1);
  });

  it('shows a collection without associated components', async () => {
    await renderLibraryCollectionPage(mockCollection.collectionNoComponents);

    expect(await screen.findByText('All Collections')).toBeInTheDocument();
    expect((await screen.findAllByText(libraryTitle))[0]).toBeInTheDocument();
    expect((await screen.findAllByText(title))[0]).toBeInTheDocument();

    expect((await screen.findAllByText('This collection is currently empty.')).length).toEqual(2);

    const addComponentButton = screen.getAllByRole('button', { name: /new/i })[1];
    fireEvent.click(addComponentButton);
    expect(screen.getByText(/add content/i)).toBeInTheDocument();
  });

  it('shows the new content button', async () => {
    await renderLibraryCollectionPage();

    expect(await screen.findByText('All Collections')).toBeInTheDocument();
    expect(await screen.findByText('Content (5)')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /new/i })).toBeInTheDocument();
    expect(screen.queryByText('Read Only')).not.toBeInTheDocument();
  });

  it('shows an empty read-only library collection, with the new button disabled', async () => {
    // Use a library mock that is read-only:
    const libraryId = mockContentLibrary.libraryIdReadOnly;
    // Update search mock so it returns no results:
    await renderLibraryCollectionPage(mockCollection.collectionNoComponents, libraryId);

    expect(await screen.findByText('All Collections')).toBeInTheDocument();

    // Show in the collection page and in the sidebar
    expect(screen.getAllByText('This collection is currently empty.').length).toEqual(2);

    expect(screen.queryByRole('button', { name: /new/i })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /new/i })).toBeDisabled();
    expect(screen.getByText('Read Only')).toBeInTheDocument();
  });

  it('show a collection without search results', async () => {
    // Update search mock so it returns no results:
    await renderLibraryCollectionPage(mockCollection.collectionNoComponents);

    expect(await screen.findByText('All Collections')).toBeInTheDocument();
    expect((await screen.findAllByText(libraryTitle))[0]).toBeInTheDocument();
    expect((await screen.findAllByText(title))[0]).toBeInTheDocument();

    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'noresults' } });

    // Ensure the search endpoint is called again, only once more since the recently modified call
    // should not be impacted by the search
    await waitFor(() => {
      expect(fetchMock).toHaveFetchedTimes(2, searchEndpoint, 'post');
    });

    expect(screen.queryByText('No matching components found in this collection.')).toBeInTheDocument();
  });

  it('should open and close new content sidebar', async () => {
    await renderLibraryCollectionPage();

    expect(await screen.findByText('All Collections')).toBeInTheDocument();
    expect(screen.queryByText(/add content/i)).not.toBeInTheDocument();

    const newButton = screen.getByRole('button', { name: /new/i });
    fireEvent.click(newButton);

    expect(screen.getByText(/add content/i)).toBeInTheDocument();

    const closeButton = screen.getByRole('button', { name: /close/i });
    fireEvent.click(closeButton);

    expect(screen.queryByText(/add content/i)).not.toBeInTheDocument();
  });

  it('should open collection Info by default', async () => {
    const expectedCollectionUsageKey = 'lib-collection:Axim:TEST:my-first-collection';

    await renderLibraryCollectionPage();

    expect(await screen.findByText('All Collections')).toBeInTheDocument();
    expect((await screen.findAllByText(libraryTitle))[0]).toBeInTheDocument();
    expect((await screen.findAllByText(title))[0]).toBeInTheDocument();
    expect((await screen.findAllByText(title))[1]).toBeInTheDocument();

    expect(screen.getByText('Manage')).toBeInTheDocument();
    expect(screen.getByText('Details')).toBeInTheDocument();
    expect(screen.getByText('Mocked ContentTagsDrawer')).toBeInTheDocument();
    expect(ContentTagsDrawer).toHaveBeenCalledWith(
      expect.objectContaining({
        id: expectedCollectionUsageKey,
      }),
      {},
    );
  });

  it('should close and open Collection Info', async () => {
    const expectedCollectionUsageKey = 'lib-collection:Axim:TEST:my-first-collection';

    await renderLibraryCollectionPage();

    expect(await screen.findByText('All Collections')).toBeInTheDocument();
    expect((await screen.findAllByText(libraryTitle))[0]).toBeInTheDocument();
    expect((await screen.findAllByText(title))[0]).toBeInTheDocument();
    expect((await screen.findAllByText(title))[1]).toBeInTheDocument();

    const collectionInfoBtn = screen.getByRole('button', { name: /collection info/i });

    // Open by default; click 'Collection info' button to close
    fireEvent.click(collectionInfoBtn);
    expect(screen.queryByText('Draft')).not.toBeInTheDocument();
    expect(screen.queryByText('(Never Published)')).not.toBeInTheDocument();

    // Open library info sidebar with 'Collection info' button
    fireEvent.click(collectionInfoBtn);
    expect(screen.getByText('Manage')).toBeInTheDocument();
    expect(screen.getByText('Details')).toBeInTheDocument();
    expect(screen.getByText('Mocked ContentTagsDrawer')).toBeInTheDocument();
    expect(ContentTagsDrawer).toHaveBeenCalledWith(
      expect.objectContaining({
        id: expectedCollectionUsageKey,
      }),
      {},
    );
  });

  it('sorts collection components', async () => {
    await renderLibraryCollectionPage();

    expect(await screen.findByTitle('Sort search results')).toBeInTheDocument();

    const testSortOption = async (optionText, sortBy, isDefault) => {
      // Open the drop-down menu
      fireEvent.click(screen.getByTitle('Sort search results'));

      // Click the option with the given text
      // Since the sort drop-down also shows the selected sort
      // option in its toggle button, we need to make sure we're
      // clicking on the last one found.
      const options = screen.getAllByText(optionText);
      expect(options.length).toBeGreaterThan(0);
      fireEvent.click(options[options.length - 1]);

      let bodyText;
      // Did the search happen with the expected sort option?
      if (Array.isArray(sortBy)) {
        bodyText = `"sort":[${sortBy.map(item => `"${item}"`).join(',')}]`;
      } else {
        bodyText = sortBy ? `"sort":["${sortBy}"]` : '"sort":[]';
      }
      await waitFor(() => {
        expect(fetchMock).toHaveBeenLastCalledWith(searchEndpoint, {
          body: expect.stringContaining(bodyText),
          method: 'POST',
          headers: expect.anything(),
        });
      });

      // Is the sort option stored in the query string?
      // Note: we can't easily check this at the moment with <MemoryRouter>
      // const searchText = isDefault ? '' : `?sort=${encodeURIComponent(sortBy)}`;
      // expect(window.location.href).toEqual(searchText);

      // Is the selected sort option shown in the toggle button (if not default)
      // as well as in the drop-down menu?
      expect(screen.getAllByText(optionText).length).toEqual(isDefault ? 1 : 2);
    };

    await testSortOption('Title, A-Z', 'display_name:asc', false);
    await testSortOption('Title, Z-A', 'display_name:desc', false);
    await testSortOption('Newest', 'created:desc', false);
    await testSortOption('Oldest', 'created:asc', false);

    // Sorting by Recently Published also sorts unpublished components by recently modified
    await testSortOption('Recently Published', ['last_published:desc', 'modified:desc'], false);

    // Re-selecting the previous sort option resets sort to default "Recently Modified"
    await testSortOption('Recently Published', 'modified:desc', true);
    expect(screen.getAllByText('Recently Modified').length).toEqual(2);

    // Enter a keyword into the search box
    const searchBox = await screen.findByRole('searchbox');
    fireEvent.change(searchBox, { target: { value: 'words to find' } });

    // Default sort option changes to "Most Relevant"
    expect((await screen.findAllByText('Most Relevant')).length).toEqual(2);
    await waitFor(() => {
      expect(fetchMock).toHaveBeenLastCalledWith(searchEndpoint, {
        body: expect.stringContaining('"sort":[]'),
        method: 'POST',
        headers: expect.anything(),
      });
    });
  });

  it('should open and close the component sidebar', async () => {
    const mockResult0 = mockResult.results[0].hits[0];
    const displayName = 'Introduction to Testing';
    expect(mockResult0.display_name).toStrictEqual(displayName);
    await renderLibraryCollectionPage();

    fireEvent.click((await screen.findAllByText(displayName))[0]);

    const sidebar = screen.getByTestId('library-sidebar');

    const { getByRole, getByText } = within(sidebar);

    await waitFor(() => expect(getByText(displayName)).toBeInTheDocument());

    const closeButton = getByRole('button', { name: /close/i });
    fireEvent.click(closeButton);

    await waitFor(() => expect(screen.queryByTestId('library-sidebar')).not.toBeInTheDocument());
  });

  it('has an empty type filter when there are no results', async () => {
    await renderLibraryCollectionPage(mockCollection.collectionNoComponents);

    const filterButton = screen.getByRole('button', { name: /type/i });
    fireEvent.click(filterButton);

    expect(screen.getByText(/no matching components/i)).toBeInTheDocument();
  });

  it('should remove component from collection and hides sidebar', async () => {
    const url = getLibraryCollectionItemsApiUrl(
      mockContentLibrary.libraryId,
      mockCollection.collectionId,
    );
    axiosMock.onDelete(url).reply(204);
    const displayName = 'Introduction to Testing';
    await renderLibraryCollectionPage();

    // open sidebar
    fireEvent.click(await screen.findByText(displayName));
    await waitFor(() => expect(screen.queryByTestId('library-sidebar')).toBeInTheDocument());

    const menuBtns = await screen.findAllByRole('button', { name: 'Component actions menu' });
    // open menu
    fireEvent.click(menuBtns[0]);

    fireEvent.click(await screen.findByText('Remove from collection'));
    await waitFor(() => {
      expect(axiosMock.history.delete.length).toEqual(1);
    });
    expect(mockShowToast).toHaveBeenCalledWith('Item successfully removed');
    // Should close sidebar as component was removed
    await waitFor(() => expect(screen.queryByTestId('library-sidebar')).not.toBeInTheDocument());
  });

  it('should show error when remove component from collection', async () => {
    const url = getLibraryCollectionItemsApiUrl(
      mockContentLibrary.libraryId,
      mockCollection.collectionId,
    );
    axiosMock.onDelete(url).reply(404);
    await renderLibraryCollectionPage();

    const menuBtns = await screen.findAllByRole('button', { name: 'Component actions menu' });
    // open menu
    fireEvent.click(menuBtns[0]);

    fireEvent.click(await screen.findByText('Remove from collection'));
    await waitFor(() => {
      expect(axiosMock.history.delete.length).toEqual(1);
    });
    expect(mockShowToast).toHaveBeenCalledWith('Failed to remove item');
  });

  it('should remove unit from collection and hides sidebar', async () => {
    const url = getLibraryCollectionItemsApiUrl(
      mockContentLibrary.libraryId,
      mockCollection.collectionId,
    );
    axiosMock.onDelete(url).reply(204);
    const displayName = 'Test Unit';
    await renderLibraryCollectionPage();

    // Wait for the unit cards to load
    await waitFor(() => expect(screen.getAllByTestId('container-card-menu-toggle').length).toBeGreaterThan(0));

    // open sidebar
    fireEvent.click(await screen.findByText(displayName));
    await waitFor(() => expect(screen.queryByTestId('library-sidebar')).toBeInTheDocument());

    // Open menu
    fireEvent.click((await screen.findAllByTestId('container-card-menu-toggle'))[0]);

    // Click remove to collection
    fireEvent.click(screen.getByRole('button', { name: 'Remove from collection' }));

    await waitFor(() => {
      expect(axiosMock.history.delete.length).toEqual(1);
    });
    expect(mockShowToast).toHaveBeenCalledWith('Item successfully removed');
    // Should close sidebar as component was removed
    await waitFor(() => expect(screen.queryByTestId('library-sidebar')).not.toBeInTheDocument());
  });

  test.each([
    {
      label: 'should create a unit inside a collection',
      containerType: 'unit',
    },
    {
      label: 'should create a section inside a collection',
      containerType: 'section',
    },
    {
      label: 'should create a subsection inside a collection',
      containerType: 'subsection',
    },
  ])('$label', async ({ containerType }) => {
    await renderLibraryCollectionPage();
    const containerTitle = `This is a Test ${containerType}`;
    const containerId = `lct:org:libId:${containerType}:1`;
    const containerUrl = getLibraryContainersApiUrl(mockContentLibrary.libraryId);
    axiosMock.onPost(containerUrl).reply(200, {
      id: containerId,
      slug: 'this-is-a-test',
      title: containerTitle,
    });
    const collectionUrl = getLibraryCollectionItemsApiUrl(
      mockContentLibrary.libraryId,
      mockCollection.collectionId,
    );
    axiosMock.onPatch(collectionUrl).reply(200);

    expect(await screen.findByRole('heading', { name: /Test Collection/i })).toBeInTheDocument();
    expect(screen.queryByText(/add content/i)).not.toBeInTheDocument();

    // Open Add content sidebar
    const newButton = screen.getByRole('button', { name: /new/i });
    fireEvent.click(newButton);
    expect(screen.getByText(/add content/i)).toBeInTheDocument();

    // Open New unit Modal
    const sidebar = screen.getByTestId('library-sidebar');
    const newContainerButton = within(sidebar).getAllByRole('button', { name: new RegExp(containerType, 'i') })[0];
    fireEvent.click(newContainerButton);
    const containerModalHeading = await screen.findByRole('heading', { name: new RegExp(`new ${containerType}`, 'i') });
    expect(containerModalHeading).toBeInTheDocument();

    // Fill the form
    const createButton = screen.getByRole('button', { name: /create/i });
    const nameField = screen.getByRole('textbox', { name: new RegExp(`name your ${containerType}`, 'i') });

    fireEvent.change(nameField, { target: { value: containerTitle } });
    fireEvent.click(createButton);

    // Check success
    await waitFor(() => expect(axiosMock.history.post.length).toBe(1));

    // Check that the unit was created
    expect(axiosMock.history.post[0].url).toBe(containerUrl);
    expect(axiosMock.history.post[0].data).toContain(`"display_name":"${containerTitle}"`);
    expect(axiosMock.history.post[0].data).toContain(`"container_type":"${containerType}"`);
    expect(mockShowToast).toHaveBeenCalledWith(
      expect.stringMatching(new RegExp(`${containerType} created successfully`, 'i')),
    );

    // Check that the unit was added to the collection
    expect(axiosMock.history.patch.length).toBe(1);
    expect(axiosMock.history.patch[0].url).toBe(collectionUrl);
    expect(axiosMock.history.patch[0].data).toContain(`"usage_keys":["${containerId}"]`);
  });
});
