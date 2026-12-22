import type MockAdapter from 'axios-mock-adapter';
import fetchMock from 'fetch-mock-jest';
import { getSiteConfig, setSiteConfig } from '@openedx/frontend-base';

import { appId, authoringRole } from '@src/constants';
import {
  fireEvent,
  initializeMocks,
  render,
  waitFor,
  within,
  type RenderResult,
} from '@src/testUtils';

import mockResult from './__mocks__/search-result.json';
import mockEmptyResult from './__mocks__/empty-search-result.json';
import mockTagsFacetResult from './__mocks__/facet-search.json';
import mockTagsFacetResultLevel0 from './__mocks__/facet-search-level0.json';
import mockTagsFacetResultLevel1 from './__mocks__/facet-search-level1.json';
import mockTagsKeywordSearchResult from './__mocks__/tags-keyword-search.json';
import SearchUI from './SearchUI';
import { getContentSearchConfigUrl } from '../search-manager/data/api';

// mockResult contains only a single result - this one:
const mockResultDisplayName = 'Test HTML Block';

// Default props for <SearchUI />
const defaults = {
  courseId: 'course-v1:org+test+123',
};
const searchEndpoint = 'http://mock.meilisearch.local/multi-search';
const facetSearchEndpoint = 'http://mock.meilisearch.local/indexes/studio/facet-search';
const tagsKeywordSearchEndpoint = 'http://mock.meilisearch.local/indexes/studio/search';

const mockNavigate = jest.fn();

jest.mock('react-router-dom', () => ({
  ...jest.requireActual('react-router-dom'), // use actual for all non-hook parts
  useNavigate: () => mockNavigate,
}));

let axiosMock: MockAdapter;

const returnEmptyResult = (_url: string, req) => {
  const requestData = JSON.parse(req.body?.toString() ?? '');
  const query = requestData?.queries[0]?.q ?? '';
  // We have to replace the query (search keywords) in the mock results with the actual query,
  // because otherwise we may have an inconsistent state that causes more queries and unexpected results.
  mockEmptyResult.results[0].query = query;
  // And fake the required '_formatted' fields; it contains the highlighting <mark>...</mark> around matched words
  // eslint-disable-next-line no-underscore-dangle, no-param-reassign
  mockEmptyResult.results[0]?.hits.forEach((hit: any) => {
    hit._formatted = { ...hit };
  });
  return mockEmptyResult;
};

describe('<SearchUI />', () => {
  beforeEach(async () => {
    // The API method to get the Meilisearch connection details uses Axios:
    ({ axiosMock } = initializeMocks());
    axiosMock.onGet(getContentSearchConfigUrl()).reply(200, {
      url: 'http://mock.meilisearch.local',
      index_name: 'studio',
      api_key: 'test-key',
    });

    // The Meilisearch client-side API uses fetch, not Axios.
    fetchMock.post(searchEndpoint, (_url, req) => {
      const requestData = JSON.parse((req.body ?? '') as string);
      const query = requestData?.queries[0]?.q ?? '';
      // We have to replace the query (search keywords) in the mock results with the actual query,
      // because otherwise Instantsearch will update the UI and change the query,
      // leading to unexpected results in the test cases.
      mockResult.results[0].query = query;
      // And fake the required '_formatted' fields; it contains the highlighting <mark>...</mark> around matched words
      // eslint-disable-next-line no-underscore-dangle, no-param-reassign
      mockResult.results[0]?.hits.forEach((hit) => {
        hit._formatted = { ...hit };
      });
      return mockResult;
    });
    fetchMock.post(tagsKeywordSearchEndpoint, mockTagsKeywordSearchResult);
  });

  afterEach(async () => {
    fetchMock.mockReset();
  });

  it('should render an empty state', async () => {
    const { getByText } = render(<SearchUI {...defaults} />);
    // Before the results have even loaded, we see this message:
    expect(getByText('Start searching to find content')).toBeInTheDocument();
    // When this UI loads, we do a "placeholder" search to load the filter options
    await waitFor(() => {
      expect(fetchMock).toHaveFetchedTimes(1, searchEndpoint, 'post');
    });
    // And that message is still displayed even after the initial results/filters have loaded:
    expect(getByText('Start searching to find content')).toBeInTheDocument();
  });

  it('should render an empty state if no result found', async () => {
    fetchMock.post(searchEndpoint, returnEmptyResult, { overwriteRoutes: true });
    const { getByText, getByRole } = render(<SearchUI {...defaults} />);
    // Return an empty result set:
    // Before the results have even loaded, we see this message:
    expect(getByText('Start searching to find content')).toBeInTheDocument();
    // When this UI loads, the UI makes a search, to get the available "block type" facet values.
    await waitFor(() => {
      expect(fetchMock).toHaveFetchedTimes(1, searchEndpoint, 'post');
    });
    // And that message is still displayed even after the initial results/filters have loaded:
    expect(getByText('Start searching to find content')).toBeInTheDocument();
    // Enter a keyword - search for 'noresults':
    fireEvent.change(getByRole('searchbox'), { target: { value: 'noresults' } });
    // Wait for the new search request to load all the results:
    await waitFor(() => {
      expect(fetchMock).toHaveFetchedTimes(2, searchEndpoint, 'post');
    });
    expect(getByText('We didn\'t find anything matching your search')).toBeInTheDocument();
  });

  it('defaults to searching "All Courses" if used outside of any particular course', async () => {
    const { getByText, queryByText, getByRole } = render(<SearchUI {...defaults} courseId="" />);
    // We default to searching all courses:
    expect(getByText('All courses')).toBeInTheDocument();
    expect(queryByText('This course')).toBeNull();
    // Wait for the initial search request that loads all the filter options:
    await waitFor(() => {
      expect(fetchMock).toHaveFetchedTimes(1, searchEndpoint, 'post');
    });
    // Enter a keyword - search for 'giraffe':
    fireEvent.change(getByRole('searchbox'), { target: { value: 'giraffe' } });
    // Wait for the new search request to load all the results:
    await waitFor(() => {
      expect(fetchMock).toHaveFetchedTimes(2, searchEndpoint, 'post');
    });
    // Now we should see the results:
    expect(queryByText('Enter a keyword')).toBeNull();
    // The result:
    expect(getByText('6 results found')).toBeInTheDocument();
    expect(getByText(mockResultDisplayName)).toBeInTheDocument();
    // Breadcrumbs showing where the result came from:
    expect(getByText('TheCourse / Section 2 / Subsection 3 / The Little Unit That Could')).toBeInTheDocument();
  });

  it('defaults to searching "This Course" if used in a course', async () => {
    const { getByText, queryByText, getByRole } = render(<SearchUI {...defaults} />);
    // We default to searching all courses:
    expect(getByText('This course')).toBeInTheDocument();
    expect(queryByText('All courses')).toBeNull();
    // Wait for the initial search request that loads all the filter options:
    await waitFor(() => {
      expect(fetchMock).toHaveFetchedTimes(1, searchEndpoint, 'post');
    });
    // Enter a keyword - search for 'giraffe':
    fireEvent.change(getByRole('searchbox'), { target: { value: 'giraffe' } });
    // Wait for the keyword search request. SearchUI uses skipUrlUpdate, so search state is
    // managed by React.useState and updated asynchronously via a 400ms debounce.
    // We wait for the 2nd fetch (initial render = 1st, keyword search = 2nd) to ensure
    // the debounce has fired and the results are from the 'giraffe' query, not the initial render.
    await waitFor(() => {
      expect(fetchMock).toHaveFetchedTimes(2, searchEndpoint, 'post');
    });
    // And make sure the request was limited to this course:
    expect(fetchMock).toHaveLastFetched((_url, req) => {
      const requestData = JSON.parse((req.body ?? '') as string);
      const requestedFilter = requestData?.queries[0].filter;
      return requestedFilter?.[1] === 'type = "course_block"'
        && requestedFilter?.[2] === 'context_key = "course-v1:org+test+123"';
    });
    // Now we should see the results:
    expect(queryByText('Enter a keyword')).toBeNull();
    // The result:
    expect(getByText('6 results found')).toBeInTheDocument();
    expect(getByText(mockResultDisplayName)).toBeInTheDocument();
    // Breadcrumbs showing where the result came from:
    expect(getByText('TheCourse / Section 2 / Subsection 3 / The Little Unit That Could')).toBeInTheDocument();
  });

  describe('results', () => {
    let rendered: RenderResult;
    beforeEach(async () => {
      rendered = render(<SearchUI {...defaults} />);
      const { getByRole } = rendered;
      fireEvent.change(getByRole('searchbox'), { target: { value: 'giraffe' } });
    });

    test('click section result navigates to the context', async () => {
      const { findAllByRole } = rendered;

      const [resultItem] = await findAllByRole('button', { name: /Section 1/ });

      // Clicking the "Open in new window" button should open the result in a new window:
      const { open } = window;
      window.open = jest.fn();
      fireEvent.click(within(resultItem).getByRole('button', { name: 'Open in new window' }));
      expect(window.open).toHaveBeenCalledWith(
        '/course/course-v1:SampleTaxonomyOrg1+STC1+2023_1'
          + '?show=block-v1%3ASampleTaxonomyOrg1%2BSTC1%2B2023_1%2Btype%40chapter%2Bblock%40c7077c8cafcf420dbc0b440bf27bad04',
        '_blank',
      );
      window.open = open;

      // Clicking in the result should navigate to the result's URL:
      fireEvent.click(resultItem);
      expect(mockNavigate).toHaveBeenCalledWith(
        '/course/course-v1:SampleTaxonomyOrg1+STC1+2023_1'
          + '?show=block-v1%3ASampleTaxonomyOrg1%2BSTC1%2B2023_1%2Btype%40chapter%2Bblock%40c7077c8cafcf420dbc0b440bf27bad04',
      );
    });

    test('click subsection result navigates to the context', async () => {
      const { findAllByRole } = rendered;

      const [resultItem] = await findAllByRole('button', { name: /Subsection 1.1/ });

      // Clicking the "Open in new window" button should open the result in a new window:
      const { open } = window;
      window.open = jest.fn();
      fireEvent.click(within(resultItem).getByRole('button', { name: 'Open in new window' }));
      expect(window.open).toHaveBeenCalledWith(
        '/course/course-v1:SampleTaxonomyOrg1+STC1+2023_1'
          + '?show=block-v1%3ASampleTaxonomyOrg1%2BSTC1%2B2023_1%2Btype%40sequential%2Bblock%4092e3e9ca156c44fa8a735f0e9e7c854f',
        '_blank',
      );
      window.open = open;

      // Clicking in the result should navigate to the result's URL:
      fireEvent.click(resultItem);
      expect(mockNavigate).toHaveBeenCalledWith(
        '/course/course-v1:SampleTaxonomyOrg1+STC1+2023_1'
          + '?show=block-v1%3ASampleTaxonomyOrg1%2BSTC1%2B2023_1%2Btype%40sequential%2Bblock%4092e3e9ca156c44fa8a735f0e9e7c854f',
      );
    });

    test('click unit result navigates to the context', async () => {
      const { findAllByRole } = rendered;

      const [resultItem] = await findAllByRole('button', { name: /Unit 1.1.1/ });

      // Clicking the "Open in new window" button should open the result in a new window:
      const { open } = window;
      window.open = jest.fn();
      fireEvent.click(within(resultItem).getByRole('button', { name: 'Open in new window' }));
      expect(window.open).toHaveBeenCalledWith(
        '/course/course-v1:SampleTaxonomyOrg1+STC1+2023_1/container/block-v1:SampleTaxonomyOrg1+STC1+2023_1+type@vertical+block@aaf8b8eb86b54281aeeab12499d2cb0b',
        '_blank',
      );
      window.open = open;

      // Clicking in the result should navigate to the result's URL:
      fireEvent.click(resultItem);
      expect(mockNavigate).toHaveBeenCalledWith(
        '/course/course-v1:SampleTaxonomyOrg1+STC1+2023_1/container/block-v1:SampleTaxonomyOrg1+STC1+2023_1+type@vertical+block@aaf8b8eb86b54281aeeab12499d2cb0b',
      );
    });

    test('click unit component result navigates to the context', async () => {
      const { findAllByRole } = rendered;

      const [resultItem] = await findAllByRole('button', { name: /Announcement/ });

      // Clicking the "Open in new window" button should open the result in a new window:
      const { open } = window;
      window.open = jest.fn();
      fireEvent.click(within(resultItem).getByRole('button', { name: 'Open in new window' }));
      expect(window.open).toHaveBeenCalledWith(
        '/course/course-v1:SampleTaxonomyOrg1+STC1+2023_1/container/block-v1:SampleTaxonomyOrg1+STC1+2023_1+type@vertical+block@aaf8b8eb86b54281aeeab12499d2cb0b'
          + '?show=block-v1%3ASampleTaxonomyOrg1%2BSTC1%2B2023_1%2Btype%40html%2Bblock%400b2d1c0722f742489602b6d8645205f4',
        '_blank',
      );
      window.open = open;

      // Clicking in the result should navigate to the result's URL:
      fireEvent.click(resultItem);
      expect(mockNavigate).toHaveBeenCalledWith(
        '/course/course-v1:SampleTaxonomyOrg1+STC1+2023_1/container/block-v1:SampleTaxonomyOrg1+STC1+2023_1+type@vertical+block@aaf8b8eb86b54281aeeab12499d2cb0b'
          + '?show=block-v1%3ASampleTaxonomyOrg1%2BSTC1%2B2023_1%2Btype%40html%2Bblock%400b2d1c0722f742489602b6d8645205f4',
      );
    });

    test('click lib component in unit result navigates to the context of encompassing lib component', async () => {
      const { findAllByRole } = rendered;

      const [resultItem] = await findAllByRole('button', { name: /Text block in Lib Component/ });

      // Clicking the "Open in new window" button should open the result in a new window:
      const { open } = window;
      window.open = jest.fn();
      fireEvent.click(within(resultItem).getByRole('button', { name: 'Open in new window' }));

      expect(window.open).toHaveBeenCalledWith(
        '/course/course-v1:SampleTaxonomyOrg1+STC1+2023_1/container/block-v1:SampleTaxonomyOrg1+STC1+2023_1+type@vertical+block@aaf8b8eb86b54281aeeab12499d2cb0b'
          + '?show=block-v1%3ASampleTaxonomyOrg1%2BSTC1%2B2023_1%2Btype%40library_content%2Bblock%40427e5cd03fbe431d9d551c67d4e280ae',
        '_blank',
      );
      window.open = open;

      // Clicking in the result should navigate to the result's URL:
      fireEvent.click(resultItem);
      expect(mockNavigate).toHaveBeenCalledWith(
        '/course/course-v1:SampleTaxonomyOrg1+STC1+2023_1/container/block-v1:SampleTaxonomyOrg1+STC1+2023_1+type@vertical+block@aaf8b8eb86b54281aeeab12499d2cb0b'
          + '?show=block-v1%3ASampleTaxonomyOrg1%2BSTC1%2B2023_1%2Btype%40library_content%2Bblock%40427e5cd03fbe431d9d551c67d4e280ae',
      );
    });

    test('click lib component result navigates to course-authoring/library', async () => {
      const { findByRole } = rendered;

      const resultItem = await findByRole('button', { name: /Library Content/ });

      // Clicking the "Open in new window" button should open the result in a new window:
      const { open } = window;
      window.open = jest.fn();
      fireEvent.click(within(resultItem).getByRole('button', { name: 'Open in new window' }));

      expect(window.open).toHaveBeenCalledWith(
        '/library/lib:org1:libafter1',
        '_blank',
      );
      window.open = open;

      // Clicking in the result should navigate to the result's URL:
      fireEvent.click(resultItem);
      expect(mockNavigate).toHaveBeenCalledWith(
        '/library/lib:org1:libafter1',
      );
    });
  });

  describe('results, with Authoring mounted at /authoring in a site under /site', () => {
    let rendered: RenderResult;
    beforeEach(async () => {
      // Authoring's root route where `src/routes.tsx` puts it, rather than at the test site's root.
      const siteConfig = getSiteConfig();
      setSiteConfig({
        ...siteConfig,
        apps: (siteConfig.apps ?? []).map((app) => (
          app.appId === appId ? { ...app, routes: [{ path: '/authoring', handle: { roles: [authoringRole] } }] } : app
        )),
      });
      rendered = render(<SearchUI {...defaults} />, {
        routerProps: { basename: '/site', initialEntries: ['/site/authoring/home'] },
      });
      fireEvent.change(rendered.getByRole('searchbox'), { target: { value: 'giraffe' } });
    });

    test('a course result navigates to its in-app path, and opens with the basename in a new window', async () => {
      const [resultItem] = await rendered.findAllByRole('button', { name: /Unit 1.1.1/ });
      const path = '/authoring/course/course-v1:SampleTaxonomyOrg1+STC1+2023_1/container/'
        + 'block-v1:SampleTaxonomyOrg1+STC1+2023_1+type@vertical+block@aaf8b8eb86b54281aeeab12499d2cb0b';

      const { open } = window;
      window.open = jest.fn();
      fireEvent.click(within(resultItem).getByRole('button', { name: 'Open in new window' }));
      expect(window.open).toHaveBeenCalledWith(`/site${path}`, '_blank');
      window.open = open;
      // The new window does not follow the result in this one.
      expect(mockNavigate).not.toHaveBeenCalled();

      fireEvent.click(resultItem);
      expect(mockNavigate).toHaveBeenCalledWith(path);
    });

    test('a library result navigates to its in-app path, and opens with the basename in a new window', async () => {
      const resultItem = await rendered.findByRole('button', { name: /Library Content/ });

      const { open } = window;
      window.open = jest.fn();
      fireEvent.click(within(resultItem).getByRole('button', { name: 'Open in new window' }));
      expect(window.open).toHaveBeenCalledWith('/site/authoring/library/lib:org1:libafter1', '_blank');
      window.open = open;

      fireEvent.keyDown(resultItem, { key: 'Enter' });
      expect(mockNavigate).toHaveBeenCalledWith('/authoring/library/lib:org1:libafter1');
    });
  });

  describe('filters', () => {
    let rendered: RenderResult;
    beforeEach(async () => {
      fetchMock.post(facetSearchEndpoint, (_path, req) => {
        const requestData = JSON.parse((req.body ?? '') as string);
        switch (requestData.facetName) {
          case 'tags.taxonomy':
            return mockTagsFacetResult;
          case 'tags.level0':
            return mockTagsFacetResultLevel0;
          case 'tags.level1':
            return mockTagsFacetResultLevel1;
          default:
            throw new Error(`Facet ${requestData.facetName} not mocked for testing`);
        }
      });

      rendered = render(<SearchUI {...defaults} />);
      // Wait for the initial search request that loads all the filter options:
      await waitFor(() => {
        expect(fetchMock).toHaveFetchedTimes(1, searchEndpoint, 'post');
      });
    });

    it('can do a keyword search and see results', async () => {
      const { getByRole, getByText } = rendered;
      // Enter a keyword - search for 'giraffe':
      fireEvent.change(getByRole('searchbox'), { target: { value: 'giraffe' } });
      // Wait for the keyword search request. SearchUI uses skipUrlUpdate, so search state is
      // managed by React.useState and updated asynchronously via a 400ms debounce.
      // We wait for the 2nd fetch (initial render = 1st, keyword search = 2nd) to ensure
      // the debounce has fired and results reflect the 'giraffe' query.
      await waitFor(() => {
        expect(fetchMock).toHaveFetchedTimes(2, searchEndpoint, 'post');
      });
      // And make sure the request was limited to this course:
      expect(fetchMock).toHaveLastFetched((_url, req) => {
        const requestData = JSON.parse((req.body ?? '') as string);
        const requestedFilter = requestData?.queries[0].filter;
        // the filter is: ['', 'type = "course_block"', 'context_key = "course-v1:org+test+123"']
        return (requestedFilter?.length === 3);
      });
      // Now we should see the results:
      expect(getByText('6 results found')).toBeInTheDocument();
      expect(getByText(mockResultDisplayName)).toBeInTheDocument();
    });

    afterEach(async () => {
      // Clear any search filters applied by the previous test so they don't leak into the next one.
      const { queryByRole } = rendered;
      const clearFilters = queryByRole('button', { name: /clear filters/i });
      if (clearFilters) {
        fireEvent.click(clearFilters);
      }
    });

    it('can filter results by component/XBlock type', async () => {
      const { getByRole, getByText } = rendered;
      // Now open the filters menu:
      fireEvent.click(getByRole('button', { name: 'Type' }), {});
      // The dropdown menu has role="group"
      await waitFor(() => {
        expect(getByRole('group')).toBeInTheDocument();
      });
      const problemFilterCheckbox = getByText(/Problem/i);
      fireEvent.click(problemFilterCheckbox, {});
      await waitFor(() => {
        expect(rendered.getByRole('button', { name: /type: problem/i, hidden: true })).toBeInTheDocument();
      });
      // Now wait for the filter to be applied and the new results to be fetched.
      await waitFor(() => {
        expect(fetchMock).toHaveFetchedTimes(2, searchEndpoint, 'post');
      });
      // Because we're mocking the results, there are no actual changes to the mock results,
      // but we can verify that the filter was sent in the request
      expect(fetchMock).toHaveLastFetched((_url, req) => {
        const requestData = JSON.parse((req.body ?? '') as string);
        const requestedFilter = requestData?.queries[0].filter;
        return JSON.stringify(requestedFilter) === JSON.stringify([
          [
            'block_type = problem',
            'content.problem_types = choiceresponse',
            'content.problem_types = multiplechoiceresponse',
            'content.problem_types = numericalresponse',
            'content.problem_types = optionresponse',
            'content.problem_types = stringresponse',
          ],
          'type = "course_block"',
          'context_key = "course-v1:org+test+123"',
        ]);
      });
    });

    it('adds the problem block type filter when all problem subtypes are selected', async () => {
      const { getByRole, getByTestId } = rendered;

      // Open the Type filter dropdown:
      fireEvent.click(getByRole('button', { name: 'Type' }), {});
      await waitFor(() => {
        expect(getByRole('group')).toBeInTheDocument();
      });

      // Open the Problem subtypes submenu via the arrow button:
      fireEvent.click(getByTestId('open-problem-item-button'), {});

      // Click every individual problem subtype. The mock result has exactly these 5 types.
      // When the last one is clicked, problems.size === problemTypesLength and
      // 'problem' is auto-added to the blocks filter (the branch under test).
      const problemTypes = [
        'choiceresponse',
        'multiplechoiceresponse',
        'numericalresponse',
        'optionresponse',
        'stringresponse',
      ];
      for (const problemType of problemTypes) {
        // eslint-disable-next-line no-await-in-loop
        const checkbox = await waitFor(
          () => document.querySelector(`input[value="${problemType}"]`) as HTMLInputElement,
        );
        fireEvent.click(checkbox);
      }

      // After all subtypes are selected, the search should include block_type = problem:
      await waitFor(() => {
        expect(fetchMock).toHaveLastFetched((_url, req) => {
          const requestData = JSON.parse((req.body ?? '') as string);
          const filter = requestData?.queries[0]?.filter;
          return Array.isArray(filter) && filter.some(
            (f: unknown) => Array.isArray(f) && f.includes('block_type = problem'),
          );
        });
      });
    });

    it('can filter results by tag', async () => {
      const { getByRole, getByLabelText } = rendered;
      // Now open the filters menu:
      fireEvent.click(getByRole('button', { name: 'Tags' }), {});
      // The dropdown menu in this case doesn't have a role; let's just assume it's displayed.
      const checkboxLabel = /^ESDC Skills and Competencies/i;
      await waitFor(() => {
        expect(getByLabelText(checkboxLabel)).toBeInTheDocument();
      });
      // In addition to the checkbox, there is another button to show the child tags:
      expect(getByLabelText(/Expand to show child tags of "ESDC Skills and Competencies"/i)).toBeInTheDocument();
      const competenciesCheckbox = getByLabelText(checkboxLabel);
      fireEvent.click(competenciesCheckbox, {});
      // Now wait for the filter to be applied and the new results to be fetched.
      await waitFor(() => {
        expect(fetchMock).toHaveFetchedTimes(2, searchEndpoint, 'post');
      });
      // Because we're mocking the results, there's no actual changes to the mock results,
      // but we can verify that the filter was sent in the request
      expect(fetchMock).toHaveLastFetched((_url, req) => {
        const requestData = JSON.parse((req.body ?? '') as string);
        const requestedFilter = requestData?.queries?.[0]?.filter;
        return JSON.stringify(requestedFilter) === JSON.stringify([
          [],
          'type = "course_block"',
          'context_key = "course-v1:org+test+123"',
          'tags.taxonomy = "ESDC Skills and Competencies"', // <-- the newly added filter, sent with the request
        ]);
      });
    });

    it('can filter results by a child tag', async () => {
      const { getByRole, getByLabelText, queryByLabelText } = rendered;
      // Now open the filters menu:
      fireEvent.click(getByRole('button', { name: 'Tags' }), {});
      // The dropdown menu in this case doesn't have a role; let's just assume it's displayed.
      const expandButtonLabel = /Expand to show child tags of "ESDC Skills and Competencies"/i;
      await waitFor(() => {
        expect(getByLabelText(expandButtonLabel)).toBeInTheDocument();
      });

      // First, the child tag is not shown:
      const childTagLabel = /^Abilities/i;
      expect(queryByLabelText(childTagLabel)).toBeNull();
      // Click on the button to show children
      const expandButton = getByLabelText(expandButtonLabel);
      fireEvent.click(expandButton, {});
      // Now the child tag is visible:
      await waitFor(() => {
        expect(queryByLabelText(childTagLabel)).toBeInTheDocument();
      });
      // Click on it:
      const abilitiesTagFilterCheckbox = getByLabelText(childTagLabel);
      fireEvent.click(abilitiesTagFilterCheckbox);
      // Now wait for the filter to be applied and the new results to be fetched.
      await waitFor(() => {
        expect(fetchMock).toHaveFetchedTimes(2, searchEndpoint, 'post');
      });
      // Because we're mocking the results, there's no actual changes to the mock results,
      // but we can verify that the filter was sent in the request
      expect(fetchMock).toHaveLastFetched((_url, req) => {
        const requestData = JSON.parse((req.body ?? '') as string);
        const requestedFilter = requestData?.queries?.[0]?.filter;
        return JSON.stringify(requestedFilter) === JSON.stringify([
          [],
          'type = "course_block"',
          'context_key = "course-v1:org+test+123"',
          'tags.level0 = "ESDC Skills and Competencies > Abilities"',
        ]);
      });
    });

    it('can do a keyword search of the tag options', async () => {
      const { getByRole, getByLabelText, queryByLabelText } = rendered;
      // Now open the filters menu:
      fireEvent.click(getByRole('button', { name: 'Tags' }), {});
      // The dropdown menu in this case doesn't have a role; let's just assume it's displayed.
      const expandButtonLabel = /Expand to show child tags of "ESDC Skills and Competencies"/i;
      await waitFor(() => {
        expect(getByLabelText(expandButtonLabel)).toBeInTheDocument();
      });

      const input = getByRole('searchbox');
      fireEvent.change(input, { target: { value: 'Lightcast' } });

      await waitFor(() => {
        expect(queryByLabelText(/^ESDC Skills and Competencies/i)).toBeNull();
      });
      expect(queryByLabelText(/^Lightcast/i)).toBeInTheDocument();
    });
  });

  describe('searchKeywords', () => {
    let rendered: RenderResult;
    beforeEach(async () => {
      rendered = render(<SearchUI {...defaults} />);
      // Wait for initial search request
      await waitFor(() => {
        expect(fetchMock).toHaveFetchedTimes(1, searchEndpoint, 'post');
      });
    });

    it('should update search results when keywords are entered', async () => {
      const { getByRole, getByText } = rendered;
      const searchBox = getByRole('searchbox');
      fireEvent.change(searchBox, { target: { value: 'test search' } });
      await waitFor(() => {
        expect(fetchMock).toHaveLastFetched((_url, req) => {
          const requestData = JSON.parse((req.body ?? '') as string);
          // Check both the first and second query.q
          return requestData?.queries[0]?.q === 'test search'
            && requestData?.queries[1]?.q === 'test search';
        });
      });
      expect(getByText('6 results found')).toBeInTheDocument();
      expect(getByText(mockResultDisplayName)).toBeInTheDocument();
    });

    it('should clear search keywords when clear button is clicked', async () => {
      const { getByRole, getByText } = rendered;
      const searchBox = getByRole('searchbox');
      fireEvent.change(searchBox, { target: { value: 'test search' } });
      const clearButton = getByRole('button', { name: /clear/i });
      fireEvent.click(clearButton);
      expect(searchBox).toHaveValue('');
      expect(getByText('Start searching to find content')).toBeInTheDocument();
    });
  });
});
